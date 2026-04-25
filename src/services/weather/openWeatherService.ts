import { OPENWEATHER_API_KEY, OPENWEATHER_TILE_LAYER } from "@env";
import { httpClient } from "@/services/http/httpClient";

interface WeatherResponse {
  wind: { deg: number };
  rain?: { "1h"?: number };
}

export interface WeatherSnapshot {
  windDegrees: number;
  isHeavyRain: boolean;
}

export const fetchWeatherSnapshot = async (
  latitude: number,
  longitude: number,
): Promise<WeatherSnapshot> => {
  const { data } = await httpClient.get<WeatherResponse>(
    "https://api.openweathermap.org/data/2.5/weather",
    {
      params: {
        lat: latitude,
        lon: longitude,
        appid: OPENWEATHER_API_KEY,
        units: "metric",
      },
    },
  );

  return {
    windDegrees: data.wind?.deg ?? 0,
    isHeavyRain: (data.rain?.["1h"] ?? 0) > 4,
  };
};

export const getWeatherTileUrlTemplate = (): string | null => {
  if (!OPENWEATHER_API_KEY) {
    return null;
  }

  const layer = OPENWEATHER_TILE_LAYER || "precipitation_new";
  return `https://tile.openweathermap.org/map/${layer}/{z}/{x}/{y}.png?appid=${OPENWEATHER_API_KEY}`;
};

export const isWeatherTileOverlayAvailable = async (
  latitude: number,
  longitude: number,
): Promise<boolean> => {
  if (!OPENWEATHER_API_KEY) {
    return false;
  }

  try {
    await fetchWeatherSnapshot(latitude, longitude);
    return true;
  } catch {
    return false;
  }
};
