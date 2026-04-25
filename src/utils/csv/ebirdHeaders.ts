export const EBIRD_IMPORT_HEADERS = [
  "Common Name",
  "Genus",
  "Species",
  "Number",
  "Species Comments",
  "Location Name",
  "Latitude",
  "Longitude",
  "Date",
  "Start Time",
  "State/Province",
  "Country",
  "Protocol",
  "Duration",
  "All Obs Reported",
  "Distance",
] as const;

export type EbirdImportHeader = (typeof EBIRD_IMPORT_HEADERS)[number];
