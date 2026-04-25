import React from "react";
import MapView, { Marker, UrlTile } from "react-native-maps";
import { StyleSheet, View } from "react-native";
import { DiscoveryTarget } from "@/features/discovery/services/discoveryEngine";
import { WeatherSnapshot } from "@/services/weather/openWeatherService";
import { UserLocationPreference } from "@/types/domain";

interface BirdingMapProps {
  location: UserLocationPreference;
  targets: DiscoveryTarget[];
  selectedTargetId: string | null;
  weatherByTargetId: Record<string, WeatherSnapshot>;
  showWeatherBadges: boolean;
  showWeatherTile: boolean;
  weatherTileUrl: string | null;
  onSelectTarget: (targetId: string) => void;
  onLongPressLocation: (latitude: number, longitude: number) => void;
}

export const BirdingMap = ({
  location,
  targets,
  selectedTargetId,
  weatherByTargetId,
  showWeatherBadges,
  showWeatherTile,
  weatherTileUrl,
  onSelectTarget,
  onLongPressLocation,
}: BirdingMapProps) => {
  return (
    <View style={styles.container}>
      <MapView
        style={styles.map}
        mapType="none"
        initialRegion={{
          latitude: location.latitude,
          longitude: location.longitude,
          latitudeDelta: 0.3,
          longitudeDelta: 0.3,
        }}
        region={{
          latitude: location.latitude,
          longitude: location.longitude,
          latitudeDelta: 0.3,
          longitudeDelta: 0.3,
        }}
        onLongPress={(event) => {
          onLongPressLocation(event.nativeEvent.coordinate.latitude, event.nativeEvent.coordinate.longitude);
        }}
      >
        <UrlTile urlTemplate="https://tile.openstreetmap.org/{z}/{x}/{y}.png" maximumZ={19} />
        {showWeatherTile && weatherTileUrl ? <UrlTile urlTemplate={weatherTileUrl} maximumZ={19} zIndex={2} /> : null}

        <Marker
          coordinate={{
            latitude: location.latitude,
            longitude: location.longitude,
          }}
          title="Selected search origin"
          pinColor="#0f766e"
        />

        {targets.map((target) => {
          const weather = weatherByTargetId[`${target.speciesCode}-${target.locationName}`];
          const badgeSuffix =
            showWeatherBadges && weather
              ? ` | Wind ${Math.round(weather.windDegrees)}° | ${weather.isHeavyRain ? "Heavy rain" : "Dry"}`
              : "";

          return (
            <Marker
              key={`${target.speciesCode}-${target.locationName}`}
              coordinate={{ latitude: target.latitude, longitude: target.longitude }}
              title={target.commonName}
              description={`${target.locationName}${badgeSuffix}`}
              pinColor={selectedTargetId === `${target.speciesCode}-${target.locationName}` ? "#dc2626" : "#2563eb"}
              onPress={() => onSelectTarget(`${target.speciesCode}-${target.locationName}`)}
            />
          );
        })}
      </MapView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: 10,
    overflow: "hidden",
    height: 320,
  },
  map: {
    flex: 1,
  },
});
