import { LifeListEntry } from "@/types/domain";

interface CsvRow {
  [key: string]: string | undefined;
}

const pick = (row: CsvRow, keys: string[]): string | undefined => {
  for (const key of keys) {
    const value = row[key]?.trim();
    if (value) {
      return value;
    }
  }
  return undefined;
};

const slugifySpecies = (value: string): string => {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "")
    .slice(0, 12);
};

export const toLifeListEntry = (row: CsvRow): LifeListEntry | null => {
  const commonName = pick(row, ["Common Name", "Common name"]);
  const scientificName = pick(row, ["Scientific Name", "Scientific name"]);
  const observedDate = pick(row, ["Observation Date", "Date", "Observed Date"]);

  if (!commonName && !scientificName) {
    return null;
  }

  const speciesCode =
    pick(row, ["Species Code", "Species code"]) ??
    slugifySpecies(scientificName ?? commonName ?? "unknown");

  return {
    speciesCode,
    commonName: commonName ?? scientificName ?? "Unknown species",
    scientificName,
    firstSeenDate: observedDate,
  };
};
