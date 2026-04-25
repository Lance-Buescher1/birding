import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system/legacy";
import { parseLifeListCsv } from "@/utils/csv/lifeListCsvParser";
import { saveLifeList } from "@/storage/lifeListStore";

export interface LifeListImportResult {
  imported: number;
  rejectedRows: number;
}

export const importLifeListFromPicker = async (): Promise<LifeListImportResult | null> => {
  const result = await DocumentPicker.getDocumentAsync({
    type: "text/csv",
    multiple: false,
    copyToCacheDirectory: true,
  });

  if (result.canceled) {
    return null;
  }

  const asset = result.assets[0];
  const csvText = await FileSystem.readAsStringAsync(asset.uri);
  const parsed = parseLifeListCsv(csvText);
  await saveLifeList(parsed.entries);

  return {
    imported: parsed.entries.length,
    rejectedRows: parsed.rejectedRows,
  };
};
