import { SpeciesCode } from "@/types/domain";

export const SENSITIVE_SPECIES_CODES: SpeciesCode[] = [
  "snoowl1",
  "grhowl",
  "baleag",
  "peregr",
  "goshwk",
];

export const isSensitiveSpecies = (speciesCode: SpeciesCode): boolean => {
  return SENSITIVE_SPECIES_CODES.includes(speciesCode);
};
