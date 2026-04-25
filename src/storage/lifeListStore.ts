import { LifeListEntry } from "@/types/domain";
import { loadJson, saveJson } from "@/storage/jsonStore";
import { STORAGE_KEYS } from "@/storage/storageKeys";

export const loadLifeList = async (): Promise<LifeListEntry[]> => {
  const list = await loadJson<LifeListEntry[]>(STORAGE_KEYS.lifeList);
  return list ?? [];
};

export const saveLifeList = async (entries: LifeListEntry[]): Promise<void> => {
  await saveJson(STORAGE_KEYS.lifeList, entries);
};
