export type SpeciesCode = string;

export interface LifeListEntry {
  speciesCode: SpeciesCode;
  commonName: string;
  scientificName?: string;
  firstSeenDate?: string;
}

export interface RecentSighting {
  speciesCode: SpeciesCode;
  commonName: string;
  scientificName?: string;
  locationName: string;
  latitude: number;
  longitude: number;
  observedAt: string;
  howMany?: number;
  isNotable?: boolean;
  rarityCode?: number;
}

export interface FieldLogEntry {
  speciesCode: SpeciesCode;
  commonName: string;
  genus?: string;
  species?: string;
  quantity: number;
  speciesComments?: string;
  locationName: string;
  latitude: number;
  longitude: number;
  date: string;
  startTime: string;
  stateProvince?: string;
  country?: string;
  protocol?: string;
  durationMinutes?: number;
  allObsReported?: boolean;
  distanceKm?: number;
}

export interface BirdingScore {
  total: number;
  recency: number;
  bioContext: number;
  temporalAlignment: number;
  weatherSynergy: number;
  notes: string[];
}

export interface HotspotScore {
  hotspotId: string;
  hotspotName: string;
  latitude: number;
  longitude: number;
  score: BirdingScore;
}

export interface CachedPayload<T> {
  updatedAt: string;
  payload: T;
}

export type LocationSelectionMode = "gps" | "manual";

export interface UserLocationPreference {
  mode: LocationSelectionMode;
  latitude: number;
  longitude: number;
  label?: string;
}
