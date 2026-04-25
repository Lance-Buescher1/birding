import { FieldLogEntry } from "@/types/domain";
import { loadJson, saveJson } from "@/storage/jsonStore";
import { STORAGE_KEYS } from "@/storage/storageKeys";

export const loadFieldLogs = async (): Promise<FieldLogEntry[]> => {
  const logs = await loadJson<FieldLogEntry[]>(STORAGE_KEYS.fieldLogs);
  return logs ?? [];
};

export const saveFieldLogs = async (logs: FieldLogEntry[]): Promise<void> => {
  await saveJson(STORAGE_KEYS.fieldLogs, logs);
};
