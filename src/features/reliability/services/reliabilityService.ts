import { calculateBirdingScore } from "@/features/reliability/services/birdingScoreEngine";
import { hasFoodSourceMatch } from "@/services/inat/inaturalistService";
import { isWithinGoldenHour } from "@/services/sunriseSunset/sunriseSunsetService";
import { fetchWeatherSnapshot } from "@/services/weather/openWeatherService";
import { HotspotScore, RecentSighting } from "@/types/domain";

const windLooksMigrationFriendly = (degrees: number): boolean => {
  return degrees >= 300 || degrees <= 60;
};

export const scoreSightingAsHotspot = async (sighting: RecentSighting): Promise<HotspotScore> => {
  const [weatherResult, foodResult, goldenHourResult] = await Promise.allSettled([
    fetchWeatherSnapshot(sighting.latitude, sighting.longitude),
    hasFoodSourceMatch(sighting.latitude, sighting.longitude, "berry"),
    isWithinGoldenHour(sighting.latitude, sighting.longitude),
  ]);

  const weather =
    weatherResult.status === "fulfilled"
      ? weatherResult.value
      : {
          windDegrees: 0,
          isHeavyRain: false,
        };
  const foodSourceMatch = foodResult.status === "fulfilled" ? foodResult.value : false;
  const withinGoldenHour = goldenHourResult.status === "fulfilled" ? goldenHourResult.value : false;

  const score = calculateBirdingScore({
    sighting,
    foodSourceMatch,
    withinGoldenHour,
    migrationWindAligned: windLooksMigrationFriendly(weather.windDegrees),
    heavyRain: weather.isHeavyRain,
  });

  return {
    hotspotId: `${sighting.speciesCode}-${sighting.locationName}`,
    hotspotName: sighting.locationName,
    latitude: sighting.latitude,
    longitude: sighting.longitude,
    score,
  };
};
