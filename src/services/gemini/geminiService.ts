import { isAxiosError } from "axios";
import { GEMINI_API_KEY } from "@env";
import { httpClient } from "@/services/http/httpClient";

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
}

const GEMINI_MODELS = ["gemini-2.0-flash", "gemini-1.5-flash-latest", "gemini-1.5-flash"] as const;

const extractText = (data: GeminiResponse): string | null => {
  return data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ?? null;
};

const fallbackSummary = (species: string): string => {
  return `${species} is currently high value based on local conditions. Check nearby habitat now while the signal remains strong.`;
};

export const buildDashboardSummary = async (input: GeminiPromptInput): Promise<string> => {
  if (!GEMINI_API_KEY) {
    throw new Error("Missing GEMINI_API_KEY");
  }

  const prompt = [
    "System: You are an expert ornithologist.",
    `Input: Top Target Bird ${input.species}, Score ${input.score}, Current Weather ${input.weather}, Local iNaturalist data ${input.localFoodContext}.`,
    "Task: Generate a 2-sentence informative summary explaining why the user should chase this bird right now based on environmental factors.",
  ].join(" ");

  for (const model of GEMINI_MODELS) {
    try {
      const { data } = await httpClient.post<GeminiResponse>(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${GEMINI_API_KEY}`,
        {
          contents: [{ parts: [{ text: prompt }] }],
        },
      );

      const modelText = extractText(data);
      if (modelText) {
        return modelText;
      }
    } catch (error) {
      if (isAxiosError(error)) {
        if (error.response?.status === 404) {
          continue;
        }
        if (error.response?.status === 429) {
          return fallbackSummary(input.species);
        }
      }
      throw error;
    }
  }

  return fallbackSummary(input.species);
};
