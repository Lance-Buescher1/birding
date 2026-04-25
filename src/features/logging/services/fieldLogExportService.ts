import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";
import { FieldLogEntry } from "@/types/domain";
import { formatFieldLogsCsv } from "@/utils/csv/fieldLogCsvFormatter";

export const exportFieldLogsCsv = async (logs: FieldLogEntry[]): Promise<boolean> => {
  if (logs.length === 0) {
    return false;
  }

  const csv = await formatFieldLogsCsv(logs);
  const fileUri = `${FileSystem.cacheDirectory}ebird-export-${Date.now()}.csv`;
  await FileSystem.writeAsStringAsync(fileUri, csv, { encoding: FileSystem.EncodingType.UTF8 });

  const canShare = await Sharing.isAvailableAsync();
  if (!canShare) {
    return false;
  }

  await Sharing.shareAsync(fileUri, {
    mimeType: "text/csv",
    dialogTitle: "Export eBird CSV",
  });

  return true;
};
