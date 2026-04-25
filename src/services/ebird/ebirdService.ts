import { EBIRD_API_KEY } from "@env";
import { httpClient } from "@/services/http/httpClient";
import { RecentSighting } from "@/types/domain";

interface EbirdRecentResponse {
  speciesCode: string;
  comName: string;
  sciName: string;
  locName: string;
  lat: number;
  lng: number;
  obsDt: string;
  howMany?: number;
  obsValid?: boolean;
  obsReviewed?: boolean;
}

export const fetchRecentSightings = async (
  latitude: number,
  longitude: number,
  radiusKm = 50,
): Promise<RecentSighting[]> => {
  const { data } = await httpClient.get<EbirdRecentResponse[]>(
    "https://api.ebird.org/v2/data/obs/geo/recent",
    {
      params: {
        lat: latitude,
        lng: longitude,
        dist: radiusKm,
      },
      headers: {
        "X-eBirdApiToken": EBIRD_API_KEY,
      },
    },
  );

  return data.map((item) => ({
    speciesCode: item.speciesCode,
    commonName: item.comName,
    scientificName: item.sciName,
    locationName: item.locName,
    latitude: item.lat,
    longitude: item.lng,
    observedAt: item.obsDt,
    howMany: item.howMany,
    isNotable: Boolean(item.obsReviewed) && !Boolean(item.obsValid),
  }));
};
