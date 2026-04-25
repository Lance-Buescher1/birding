import { LifeListEntry } from "@/types/domain";

interface CsvRow {
  [key: string]: string | undefined;
}

export const toLifeListEntry = (row: CsvRow): LifeListEntry | null => {
  const speciesCode = row["Species Code"]?.trim();
  const commonName = row["Common Name"]?.trim();
  const scientificName = row["Scientific Name"]?.trim();
  const date = row["Observation Date"]?.trim();

  if (!speciesCode || !commonName) {
    return null;
  }

  return {
    speciesCode,
    commonName,
    scientificName,
    firstSeenDate: date,
  };
};
