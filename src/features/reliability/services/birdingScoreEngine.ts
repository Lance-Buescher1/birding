import { BirdingScore, RecentSighting } from "@/types/domain";

export interface ReliabilityInputs {
  sighting: RecentSighting;
  foodSourceMatch: boolean;
  withinGoldenHour: boolean;
  migrationWindAligned: boolean;
  heavyRain: boolean;
  shorebirdTarget?: boolean;
}

const clamp = (value: number, min: number, max: number): number => Math.max(min, Math.min(value, max));

const recencyPoints = (observedAt: string): number => {
  const seenAtMs = new Date(observedAt).getTime();
  const diffHours = (Date.now() - seenAtMs) / (1000 * 60 * 60);
  const normalized = clamp((20 - diffHours) / 17, 0, 1);
  return Math.round(35 * normalized);
};

export const calculateBirdingScore = (inputs: ReliabilityInputs): BirdingScore => {
  const recency = recencyPoints(inputs.sighting.observedAt);
  const bioContext = inputs.foodSourceMatch ? 25 : 8;
  const temporalAlignment = inputs.withinGoldenHour ? 20 : 6;

  let weatherSynergy = inputs.migrationWindAligned ? 20 : 10;
  if (inputs.heavyRain && !inputs.shorebirdTarget) {
    weatherSynergy -= 10;
  }
  weatherSynergy = clamp(weatherSynergy, 0, 20);

  const total = clamp(recency + bioContext + temporalAlignment + weatherSynergy, 0, 100);

  return {
    total,
    recency,
    bioContext,
    temporalAlignment,
    weatherSynergy,
    notes: [
      `Recency ${recency}/35`,
      `Bio-context ${bioContext}/25`,
      `Temporal alignment ${temporalAlignment}/20`,
      `Weather synergy ${weatherSynergy}/20`,
    ],
  };
};
