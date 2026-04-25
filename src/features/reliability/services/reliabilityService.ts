import { calculateBirdingScore } from "@/features/reliability/services/birdingScoreEngine";
import { hasFoodSourceMatch } from "@/services/inat/inaturalistService";
import { isWithinGoldenHour } from "@/services/sunriseSunset/sunriseSunsetService";
import { fetchWeatherSnapshot } from "@/services/weather/openWeatherService";
import { HotspotScore, RecentSighting } from "@/types/domain";

const windLooksMigrationFriendly = (degrees: number): boolean => {
  return degrees >= 300 || degrees <= 60;
};

export const scoreSightingAsHotspot = async (sighting: RecentSighting): Promise<HotspotScore> => {
  const weather = await fetchWeatherSnapshot(sighting.latitude, sighting.longitude);
  const [foodSourceMatch, withinGoldenHour] = await Promise.all([
    hasFoodSourceMatch(sighting.latitude, sighting.longitude, "berry"),
    isWithinGoldenHour(sighting.latitude, sighting.longitude),
  ]);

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
