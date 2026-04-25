import { httpClient } from "@/services/http/httpClient";

interface InatResponse {
  results: Array<{ taxon?: { preferred_common_name?: string } }>;
}

export const hasFoodSourceMatch = async (
  latitude: number,
  longitude: number,
  expectedFoodKeyword: string,
): Promise<boolean> => {
  const { data } = await httpClient.get<InatResponse>(
    "https://api.inaturalist.org/v1/observations",
    {
      params: {
        lat: latitude,
        lng: longitude,
        radius: 5,
        per_page: 25,
      },
    },
  );

  const normalized = expectedFoodKeyword.toLowerCase();
  return data.results.some((entry) =>
    (entry.taxon?.preferred_common_name ?? "").toLowerCase().includes(normalized),
  );
};
