import { CachedPayload } from "@/types/domain";
import { loadJson, saveJson } from "@/storage/jsonStore";

export const loadCachedPayload = async <T>(
  key: string,
): Promise<CachedPayload<T> | null> => {
  return loadJson<CachedPayload<T>>(key);
};

export const saveCachedPayload = async <T>(
  key: string,
  payload: T,
): Promise<void> => {
  await saveJson<CachedPayload<T>>(key, {
    payload,
    updatedAt: new Date().toISOString(),
  });
};
