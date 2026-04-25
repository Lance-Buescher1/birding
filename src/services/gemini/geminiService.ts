import { isAxiosError } from "axios";
import { GEMINI_API_KEY } from "@env";
import { httpClient } from "@/services/http/httpClient";
import { loadJson, saveJson } from "@/storage/jsonStore";

interface GeminiResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{ text?: string }>;
    };
  }>;
}

export interface GeminiPromptInput {
  species: string;
  score: number;
  weather: string;
  localFoodContext: string;
  latitude?: number;
  longitude?: number;
}

const GEMINI_MODELS = ["gemini-2.5-flash", "gemini-2.5-flash-lite"] as const;
const SUMMARY_CACHE_KEY = "gemini_dashboard_summary_cache_v1";
const SUMMARY_TTL_MS = 20 * 60 * 1000;
const FALLBACK_TTL_MS = 3 * 60 * 1000;
const RATE_LIMIT_COOLDOWN_MS = 60 * 1000;

interface SummaryCacheEntry {
  summary: string;
  expiresAtMs: number;
  isFallback: boolean;
}

type SummaryCacheRecord = Record<string, SummaryCacheEntry>;

const memoryCache = new Map<string, SummaryCacheEntry>();
const inFlightRequests = new Map<string, Promise<string>>();

let persistentCache: SummaryCacheRecord | null = null;
let persistentCacheLoadPromise: Promise<void> | null = null;
let cooldownUntilMs = 0;

const extractText = (data: GeminiResponse): string | null => {
  return data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ?? null;
};

const fallbackSummary = (species: string): string => {
  return `${species} is currently high value based on local conditions. Check nearby habitat now while the signal remains strong.`;
};

const getScoreBand = (score: number): "low" | "medium" | "high" => {
  if (score < 40) {
    return "low";
  }
  if (score < 70) {
    return "medium";
  }
  return "high";
};

const getLocationBucket = (latitude?: number, longitude?: number): string => {
  if (typeof latitude !== "number" || typeof longitude !== "number") {
    return "unknown";
  }
  return `${latitude.toFixed(2)},${longitude.toFixed(2)}`;
};

const getCacheKey = (input: GeminiPromptInput): string => {
  const scoreBand = getScoreBand(input.score);
  const locationBucket = getLocationBucket(input.latitude, input.longitude);
  return [input.species.trim().toLowerCase(), scoreBand, locationBucket].join("|");
};

const ensurePersistentCacheLoaded = async (): Promise<void> => {
  if (persistentCache) {
    return;
  }
  if (!persistentCacheLoadPromise) {
    persistentCacheLoadPromise = (async () => {
      persistentCache = (await loadJson<SummaryCacheRecord>(SUMMARY_CACHE_KEY)) ?? {};
      for (const [key, value] of Object.entries(persistentCache)) {
        memoryCache.set(key, value);
      }
    })();
  }
  await persistentCacheLoadPromise;
};

const persistCache = async (): Promise<void> => {
  if (!persistentCache) {
    return;
  }
  await saveJson(SUMMARY_CACHE_KEY, persistentCache);
};

const getCachedSummary = (cacheKey: string): string | null => {
  const cached = memoryCache.get(cacheKey);
  if (!cached) {
    return null;
  }

  if (cached.expiresAtMs <= Date.now()) {
    memoryCache.delete(cacheKey);
    if (persistentCache) {
      delete persistentCache[cacheKey];
      void persistCache();
    }
    return null;
  }

  return cached.summary;
};

const setCachedSummary = (cacheKey: string, summary: string, isFallback: boolean, ttlMs: number): void => {
  const entry: SummaryCacheEntry = {
    summary,
    expiresAtMs: Date.now() + ttlMs,
    isFallback,
  };

  memoryCache.set(cacheKey, entry);
  if (persistentCache) {
    persistentCache[cacheKey] = entry;
    void persistCache();
  }
};

export const buildDashboardSummary = async (input: GeminiPromptInput): Promise<string> => {
  if (!GEMINI_API_KEY) {
    throw new Error("Missing GEMINI_API_KEY");
  }

  await ensurePersistentCacheLoaded();

  const cacheKey = getCacheKey(input);
  const cachedSummary = getCachedSummary(cacheKey);
  if (cachedSummary) {
    return cachedSummary;
  }

  if (Date.now() < cooldownUntilMs) {
    return fallbackSummary(input.species);
  }

  const inFlight = inFlightRequests.get(cacheKey);
  if (inFlight) {
    return inFlight;
  }

  const prompt = [
    "System: You are an expert ornithologist.",
    `Input: Top Target Bird ${input.species}, Score ${input.score}, Current Weather ${input.weather}, Local iNaturalist data ${input.localFoodContext}.`,
    "Task: Generate a 2-sentence informative summary explaining why the user should chase this bird right now based on environmental factors.",
  ].join(" ");

  const requestPromise = (async (): Promise<string> => {
    for (const model of GEMINI_MODELS) {
      try {
        const { data } = await httpClient.post<GeminiResponse>(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${GEMINI_API_KEY}`,
          {
            contents: [{ parts: [{ text: prompt }] }],
          },
        );

        console.log(`[${model}] API Response:`, JSON.stringify(data, null, 2));

        const modelText = extractText(data);
        if (modelText) {
          setCachedSummary(cacheKey, modelText, false, SUMMARY_TTL_MS);
          return modelText;
        }
      } catch (error) {
        if (isAxiosError(error)) {
          console.error(`[${model}] Axios Error: ${error.response?.status}`, error.response?.data);
          if (error.response?.status === 404) {
            continue;
          }
          if (error.response?.status === 429) {
            cooldownUntilMs = Date.now() + RATE_LIMIT_COOLDOWN_MS;
            const fallback = fallbackSummary(input.species);
            setCachedSummary(cacheKey, fallback, true, FALLBACK_TTL_MS);
            return fallback;
          }
        }
        throw error;
      }
    }

    const fallback = fallbackSummary(input.species);
    setCachedSummary(cacheKey, fallback, true, FALLBACK_TTL_MS);
    return fallback;
  })();

  inFlightRequests.set(cacheKey, requestPromise);
  try {
    return await requestPromise;
  } finally {
    inFlightRequests.delete(cacheKey);
  }
};
