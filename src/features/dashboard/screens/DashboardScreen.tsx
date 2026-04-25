import React, { useMemo, useState } from "react";
import { isAxiosError } from "axios";
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { buildDiscoveryFeed } from "@/features/discovery/services/discoveryEngine";
import { EthicsWarningModal } from "@/features/ethics/components/EthicsWarningModal";
import { isSensitiveSpecies } from "@/features/ethics/sensitiveSpeciesCodes";
import { exportFieldLogsCsv } from "@/features/logging/services/fieldLogExportService";
import { importLifeListFromPicker } from "@/features/logging/services/lifeListImportService";
import { scoreSightingAsHotspot } from "@/features/reliability/services/reliabilityService";
import { buildDashboardSummary } from "@/services/gemini/geminiService";
import { fetchRecentSightings } from "@/services/ebird/ebirdService";
import { loadFieldLogs } from "@/storage/fieldLogStore";
import { loadLifeList } from "@/storage/lifeListStore";
import { HotspotScore, RecentSighting } from "@/types/domain";

const FALLBACK_COORDS = { latitude: 40.7128, longitude: -74.006 };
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

  const discoveryTargets = useMemo(() => buildDiscoveryFeed(sightings, []), [sightings]);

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

  const handleRefreshTargets = async () => {
    try {
      const warnings: string[] = [];
      const list = await loadLifeList();
      setLifeListCount(list.length);

      const recent = await fetchRecentSightings(FALLBACK_COORDS.latitude, FALLBACK_COORDS.longitude);
      setSightings(recent);
      if (recent.length === 0) {
        return;
      }

      let best: HotspotScore | null = null;
      try {
        best = await scoreSightingAsHotspot(recent[0]);
        setTopHotspot(best);
      } catch (error) {
        warnings.push(getAxiosFailureLabel(error));
        setTopHotspot(null);
      }

      const topTarget = buildDiscoveryFeed(recent, list)[0];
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
        });
        setSummary(aiSummary);
      } catch (error) {
        warnings.push(getAxiosFailureLabel(error));
        setSummary(DEFAULT_SUMMARY);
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

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Birding Dashboard</Text>
      <Text style={styles.meta}>Life List Entries: {lifeListCount}</Text>

      <View style={styles.buttonRow}>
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
        <Text style={styles.cardTitle}>Discovery Targets</Text>
        <Text>{discoveryTargets[0]?.commonName ?? "No targets yet"}</Text>
        <Text>{discoveryTargets[0]?.badge ?? "No badge assigned"}</Text>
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
});
