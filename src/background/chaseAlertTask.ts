import * as BackgroundFetch from "expo-background-fetch";
import * as Location from "expo-location";
import * as Notifications from "expo-notifications";
import * as TaskManager from "expo-task-manager";
import { fetchRecentSightings } from "@/services/ebird/ebirdService";
import { loadCachedPayload, saveCachedPayload } from "@/storage/cacheStore";
import { STORAGE_KEYS } from "@/storage/storageKeys";
import { RecentSighting } from "@/types/domain";

const TASK_NAME = "birding-chase-alert-task";
const TEN_MILES_IN_KM = 16.09;

const toRad = (value: number): number => (value * Math.PI) / 180;

const distanceKm = (aLat: number, aLng: number, bLat: number, bLng: number): number => {
  const earthRadiusKm = 6371;
  const dLat = toRad(bLat - aLat);
  const dLng = toRad(bLng - aLng);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(aLat)) * Math.cos(toRad(bLat)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return earthRadiusKm * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
};

const isHighTier = (sighting: RecentSighting): boolean => {
  return Boolean(sighting.isNotable) || (sighting.rarityCode ?? 0) >= 3;
};

TaskManager.defineTask(TASK_NAME, async () => {
  try {
    const location = await Location.getCurrentPositionAsync({});
    const { latitude, longitude } = location.coords;
    const latest = await fetchRecentSightings(latitude, longitude);
    const cached = await loadCachedPayload<RecentSighting[]>(STORAGE_KEYS.recentSightingsCache);
    const cachedCodes = new Set((cached?.payload ?? []).map((item) => item.speciesCode));

    const newHighTierNearby = latest.find((sighting) => {
      const isNew = !cachedCodes.has(sighting.speciesCode);
      if (!isNew || !isHighTier(sighting)) {
        return false;
      }
      return distanceKm(latitude, longitude, sighting.latitude, sighting.longitude) <= TEN_MILES_IN_KM;
    });

    if (newHighTierNearby) {
      const km = distanceKm(latitude, longitude, newHighTierNearby.latitude, newHighTierNearby.longitude);
      const miles = (km * 0.621371).toFixed(1);
      await Notifications.scheduleNotificationAsync({
        content: {
          title: "CHASE ALERT",
          body: `${newHighTierNearby.commonName} spotted ${miles} miles away!`,
        },
        trigger: null,
      });
    }

    await saveCachedPayload(STORAGE_KEYS.recentSightingsCache, latest);
    return BackgroundFetch.BackgroundFetchResult.NewData;
  } catch {
    return BackgroundFetch.BackgroundFetchResult.Failed;
  }
});

export const registerChaseAlertTask = async (): Promise<void> => {
  await BackgroundFetch.registerTaskAsync(TASK_NAME, {
    minimumInterval: 60 * 60,
    stopOnTerminate: false,
    startOnBoot: true,
  });
};
