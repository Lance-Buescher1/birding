import { json2csv } from "json-2-csv";
import { FieldLogEntry } from "@/types/domain";
import { EBIRD_IMPORT_HEADERS } from "@/utils/csv/ebirdHeaders";

type EbirdCsvRecord = Record<(typeof EBIRD_IMPORT_HEADERS)[number], string | number>;

const toRecord = (entry: FieldLogEntry): EbirdCsvRecord => ({
  "Common Name": entry.commonName,
  Genus: entry.genus ?? "",
  Species: entry.species ?? "",
  Number: entry.quantity,
  "Species Comments": entry.speciesComments ?? "",
  "Location Name": entry.locationName,
  Latitude: entry.latitude,
  Longitude: entry.longitude,
  Date: entry.date,
  "Start Time": entry.startTime,
  "State/Province": entry.stateProvince ?? "",
  Country: entry.country ?? "",
  Protocol: entry.protocol ?? "Traveling",
  Duration: entry.durationMinutes ?? 0,
  "All Obs Reported": entry.allObsReported ? "Y" : "N",
  Distance: entry.distanceKm ?? 0,
});

export const formatFieldLogsCsv = async (logs: FieldLogEntry[]): Promise<string> => {
  return json2csv(logs.map(toRecord), {
    keys: [...EBIRD_IMPORT_HEADERS],
  });
};
