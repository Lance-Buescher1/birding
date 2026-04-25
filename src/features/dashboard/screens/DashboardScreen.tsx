import React, { useMemo, useState } from "react";
import { isAxiosError } from "axios";
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { buildDiscoveryFeed } from "@/features/discovery/services/discoveryEngine";
import { BirdingMap } from "@/features/dashboard/components/BirdingMap";
import { EthicsWarningModal } from "@/features/ethics/components/EthicsWarningModal";
import { isSensitiveSpecies } from "@/features/ethics/sensitiveSpeciesCodes";
import { exportFieldLogsCsv } from "@/features/logging/services/fieldLogExportService";
import { importLifeListFromPicker } from "@/features/logging/services/lifeListImportService";
import { scoreSightingAsHotspot } from "@/features/reliability/services/reliabilityService";
import { buildDashboardSummary } from "@/services/gemini/geminiService";
import { fetchRecentSightings } from "@/services/ebird/ebirdService";
import {
  loadLocationPreference,
  resolveCurrentGpsLocation,
  saveLocationPreference,
} from "@/services/location/locationPreferenceService";
import {
  fetchWeatherSnapshot,
  getWeatherTileUrlTemplate,
  isWeatherTileOverlayAvailable,
  WeatherSnapshot,
} from "@/services/weather/openWeatherService";
import { loadFieldLogs } from "@/storage/fieldLogStore";
import { loadLifeList } from "@/storage/lifeListStore";
import { HotspotScore, RecentSighting, UserLocationPreference } from "@/types/domain";

const DEFAULT_SUMMARY =
  "Environmental services are temporarily unavailable. Discovery targets are still updated.";

const getAxiosFailureLabel = (error: unknown): string => {
  if (!isAxiosError(error)) {
    return "Unknown service";
  }

  const status = error.response?.status;
  const requestUrl = error.config?.url ?? "";

  if (requestUrl.includes("openweathermap")) {
    return `OpenWeather (${status ?? "network"})`;
  }
  if (requestUrl.includes("generativelanguage.googleapis")) {
    return `Gemini (${status ?? "network"})`;
  }
  if (requestUrl.includes("inaturalist")) {
    return `iNaturalist (${status ?? "network"})`;
  }
  if (requestUrl.includes("sunrise-sunset")) {
    return `Sunrise-Sunset (${status ?? "network"})`;
  }

  return `API (${status ?? "network"})`;
};

export const DashboardScreen = () => {
  const [lifeListCount, setLifeListCount] = useState(0);
  const [sightings, setSightings] = useState<RecentSighting[]>([]);
  const [topHotspot, setTopHotspot] = useState<HotspotScore | null>(null);
  const [summary, setSummary] = useState("Load sightings to generate your birding brief.");
  const [warningVisible, setWarningVisible] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState<UserLocationPreference | null>(null);
  const [selectedTargetId, setSelectedTargetId] = useState<string | null>(null);
  const [weatherByTargetId, setWeatherByTargetId] = useState<Record<string, WeatherSnapshot>>({});
  const [showWeatherTileOverlay, setShowWeatherTileOverlay] = useState(true);

  const discoveryTargets = useMemo(() => buildDiscoveryFeed(sightings, []).slice(0, 10), [sightings]);
  const weatherTileUrl = useMemo(() => getWeatherTileUrlTemplate(), []);

  const targetIdFor = (target: RecentSighting): string => `${target.speciesCode}-${target.locationName}`;

  const handleImportLifeList = async () => {
    try {
      const result = await importLifeListFromPicker();
      if (!result) {
        return;
      }
      setLifeListCount(result.imported);
      Alert.alert("Life list imported", `${result.imported} records imported, ${result.rejectedRows} skipped.`);
    } catch (error) {
      Alert.alert("Import failed", String(error));
    }
  };

  const ensureLocationSelection = async (): Promise<UserLocationPreference> => {
    if (selectedLocation) {
      return selectedLocation;
    }

    const loaded = await loadLocationPreference();
    setSelectedLocation(loaded);
    return loaded;
  };

  const updateLocation = async (location: UserLocationPreference): Promise<void> => {
    setSelectedLocation(location);
    await saveLocationPreference(location);
  };

  const handleUseMyLocation = async () => {
    try {
      const gps = await resolveCurrentGpsLocation();
      if (!gps) {
        Alert.alert("Location denied", "Using your saved manual location instead.");
        return;
      }

      await updateLocation(gps);
      Alert.alert("Location updated", "Now using your current GPS position.");
    } catch (error) {
      Alert.alert("Location error", String(error));
    }
  };

  const handleSetManualLocation = async (latitude: number, longitude: number) => {
    try {
      await updateLocation({
        mode: "manual",
        latitude,
        longitude,
        label: "Manual map pin",
      });
      Alert.alert("Manual location saved", "Refresh targets to use this location.");
    } catch (error) {
      Alert.alert("Save location failed", String(error));
    }
  };

  const handleRefreshTargets = async () => {
    try {
      const warnings: string[] = [];
      const location = await ensureLocationSelection();
      const list = await loadLifeList();
      setLifeListCount(list.length);

      const recent = await fetchRecentSightings(location.latitude, location.longitude);
      setSightings(recent);
      if (recent.length === 0) {
        return;
      }

      const topTen = buildDiscoveryFeed(recent, list).slice(0, 10);
      setSelectedTargetId(targetIdFor(topTen[0] ?? recent[0]));

      let best: HotspotScore | null = null;
      try {
        best = await scoreSightingAsHotspot(recent[0]);
        setTopHotspot(best);
      } catch (error) {
        warnings.push(getAxiosFailureLabel(error));
        setTopHotspot(null);
      }

      const topTarget = topTen[0];
      if (!topTarget) {
        return;
      }

      if (isSensitiveSpecies(topTarget.speciesCode)) {
        setWarningVisible(true);
      }

      try {
        const aiSummary = await buildDashboardSummary({
          species: topTarget.commonName,
          score: best?.score.total ?? 50,
          weather: "Wind and rain evaluated from local weather feed",
          localFoodContext: "Nearby ecological observations analyzed",
          latitude: topTarget.latitude,
          longitude: topTarget.longitude,
        });
        setSummary(aiSummary);
      } catch (error) {
        warnings.push(getAxiosFailureLabel(error));
        setSummary(DEFAULT_SUMMARY);
      }

      const tileAvailable = await isWeatherTileOverlayAvailable(location.latitude, location.longitude);
      setShowWeatherTileOverlay(tileAvailable);
      if (!tileAvailable) {
        const weatherResults = await Promise.allSettled(
          topTen.map(async (target) => ({
            targetId: targetIdFor(target),
            weather: await fetchWeatherSnapshot(target.latitude, target.longitude),
          })),
        );
        const weatherMap = weatherResults.reduce<Record<string, WeatherSnapshot>>((acc, result) => {
          if (result.status === "fulfilled") {
            acc[result.value.targetId] = result.value.weather;
          }
          return acc;
        }, {});
        setWeatherByTargetId(weatherMap);
      } else {
        setWeatherByTargetId({});
      }

      if (warnings.length > 0) {
        const uniqueWarnings = [...new Set(warnings)];
        Alert.alert(
          "Refresh partially complete",
          `Discovery targets loaded, but these integrations failed: ${uniqueWarnings.join(", ")}. Check API keys in .env.`,
        );
      }
    } catch (error) {
      Alert.alert("Refresh failed", String(error));
    }
  };

  const handleExportLogs = async () => {
    try {
      const logs = await loadFieldLogs();
      const shared = await exportFieldLogsCsv(logs);
      if (!shared) {
        Alert.alert("No export", "No field logs to export or sharing is unavailable.");
      }
    } catch (error) {
      Alert.alert("Export failed", String(error));
    }
  };

  React.useEffect(() => {
    loadLocationPreference()
      .then((location) => {
        setSelectedLocation(location);
      })
      .catch(() => {
        // Keep dashboard usable without persisted location.
      });
  }, []);

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Birding Dashboard</Text>
      <Text style={styles.meta}>Life List Entries: {lifeListCount}</Text>
      <Text style={styles.meta}>
        Search Origin:{" "}
        {selectedLocation
          ? `${selectedLocation.mode.toUpperCase()} (${selectedLocation.latitude.toFixed(3)}, ${selectedLocation.longitude.toFixed(3)})`
          : "Loading..."}
      </Text>

      <View style={styles.buttonRow}>
        <Pressable style={styles.button} onPress={handleUseMyLocation}>
          <Text style={styles.buttonText}>Use My Location (GPS)</Text>
        </Pressable>
        <Pressable style={styles.button} onPress={handleImportLifeList}>
          <Text style={styles.buttonText}>Import Life List CSV</Text>
        </Pressable>
        <Pressable style={styles.button} onPress={handleRefreshTargets}>
          <Text style={styles.buttonText}>Refresh Targets</Text>
        </Pressable>
        <Pressable style={styles.button} onPress={handleExportLogs}>
          <Text style={styles.buttonText}>Export Field Logs CSV</Text>
        </Pressable>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Bird + Weather Map</Text>
        {selectedLocation ? (
          <>
            <BirdingMap
              location={selectedLocation}
              targets={discoveryTargets}
              selectedTargetId={selectedTargetId}
              weatherByTargetId={weatherByTargetId}
              showWeatherBadges={!showWeatherTileOverlay}
              showWeatherTile={showWeatherTileOverlay}
              weatherTileUrl={weatherTileUrl}
              onSelectTarget={setSelectedTargetId}
              onLongPressLocation={handleSetManualLocation}
            />
            <Text style={styles.hintText}>
              Long-press map to set manual location. Weather mode:{" "}
              {showWeatherTileOverlay ? "Tile overlay" : "Hotspot badges fallback"}.
            </Text>
          </>
        ) : (
          <Text>Loading location...</Text>
        )}
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Top 10 Discovery Targets</Text>
        {discoveryTargets.length === 0 ? (
          <Text>No targets yet</Text>
        ) : (
          discoveryTargets.map((target, index) => {
            const targetId = targetIdFor(target);
            const weather = weatherByTargetId[targetId];
            return (
              <Pressable key={targetId} style={styles.rankRow} onPress={() => setSelectedTargetId(targetId)}>
                <Text style={styles.rankText}>
                  #{index + 1} {target.commonName} {target.badge ? `(${target.badge})` : ""}
                </Text>
                <Text style={styles.rankMeta}>
                  {target.locationName}
                  {weather ? ` | Wind ${Math.round(weather.windDegrees)}°` : ""}
                </Text>
              </Pressable>
            );
          })
        )}
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Reliability Mode</Text>
        <Text>Top Hotspot: {topHotspot?.hotspotName ?? "Not scored"}</Text>
        <Text>Birding Score: {topHotspot?.score.total ?? "-"}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>AI Summary</Text>
        <Text>{summary}</Text>
      </View>

      <EthicsWarningModal visible={warningVisible} onAcknowledge={() => setWarningVisible(false)} />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 16,
    gap: 12,
  },
  title: {
    fontSize: 24,
    fontWeight: "700",
  },
  meta: {
    color: "#475569",
  },
  buttonRow: {
    gap: 8,
  },
  button: {
    backgroundColor: "#0f766e",
    borderRadius: 8,
    padding: 12,
  },
  buttonText: {
    color: "#fff",
    fontWeight: "600",
  },
  card: {
    backgroundColor: "#fff",
    borderRadius: 10,
    padding: 14,
    gap: 4,
  },
  cardTitle: {
    fontWeight: "700",
  },
  hintText: {
    marginTop: 8,
    fontSize: 12,
    color: "#475569",
  },
  rankRow: {
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: "#e2e8f0",
  },
  rankText: {
    fontWeight: "600",
  },
  rankMeta: {
    color: "#475569",
    fontSize: 12,
  },
});
