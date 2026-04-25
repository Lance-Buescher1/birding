import * as Location from "expo-location";
import { saveJson, loadJson } from "@/storage/jsonStore";
import { STORAGE_KEYS } from "@/storage/storageKeys";
import { UserLocationPreference } from "@/types/domain";

const DEFAULT_LOCATION: UserLocationPreference = {
  mode: "manual",
  latitude: 40.7128,
  longitude: -74.006,
  label: "Fallback location (NYC)",
};

export const loadLocationPreference = async (): Promise<UserLocationPreference> => {
  const saved = await loadJson<UserLocationPreference>(STORAGE_KEYS.userLocationPreference);
  return saved ?? DEFAULT_LOCATION;
};

export const saveLocationPreference = async (location: UserLocationPreference): Promise<void> => {
  await saveJson(STORAGE_KEYS.userLocationPreference, location);
};

export const resolveCurrentGpsLocation = async (): Promise<UserLocationPreference | null> => {
  const permission = await Location.requestForegroundPermissionsAsync();
  if (permission.status !== "granted") {
    return null;
  }

  const position = await Location.getCurrentPositionAsync({
    accuracy: Location.Accuracy.Balanced,
  });

  return {
    mode: "gps",
    latitude: position.coords.latitude,
    longitude: position.coords.longitude,
    label: "My current location",
  };
};
