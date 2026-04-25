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

export const buildDashboardSummary = async (input: GeminiPromptInput): Promise<string> => {
  const prompt = [
    "System: You are an expert ornithologist.",
    `Input: Top Target Bird ${input.species}, Score ${input.score}, Current Weather ${input.weather}, Local iNaturalist data ${input.localFoodContext}.`,
    "Task: Generate a 2-sentence informative summary explaining why the user should chase this bird right now based on environmental factors.",
  ].join(" ");

  const { data } = await httpClient.post<GeminiResponse>(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${GEMINI_API_KEY}`,
    {
      contents: [{ parts: [{ text: prompt }] }],
    },
  );

  const modelText = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
  if (!modelText) {
    return `${input.species} is currently high value based on local conditions. Check nearby habitat now while the signal remains strong.`;
  }
  return modelText;
};
