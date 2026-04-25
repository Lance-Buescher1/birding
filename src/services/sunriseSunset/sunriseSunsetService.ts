import { httpClient } from "@/services/http/httpClient";

interface SunriseResponse {
  results: {
    sunrise: string;
    sunset: string;
  };
}

const hoursDiff = (a: Date, b: Date): number => {
  return Math.abs(a.getTime() - b.getTime()) / (1000 * 60 * 60);
};

export const isWithinGoldenHour = async (
  latitude: number,
  longitude: number,
  now = new Date(),
): Promise<boolean> => {
  const { data } = await httpClient.get<SunriseResponse>("https://api.sunrise-sunset.org/json", {
    params: { lat: latitude, lng: longitude, formatted: 0 },
  });

  const sunrise = new Date(data.results.sunrise);
  const sunset = new Date(data.results.sunset);

  return hoursDiff(now, sunrise) <= 1 || hoursDiff(now, sunset) <= 1;
};
