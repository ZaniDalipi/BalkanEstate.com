import { GoogleGenAI } from '@google/genai';
import { GEMINI_OFF_MESSAGE, isGeminiAllowed } from '../domain/geminiAccess';

/** Google makes the room pictures and nothing else; texts are Claude's (claudeClient.ts). The key stays on the server. GEMINI_API_KEY is the older name of the same setting. */
const geminiKey = (): string | undefined => process.env.GOOGLE_AI_API_KEY || process.env.GEMINI_API_KEY;
/** False in development, key or not. */
export const isGeminiConfigured = (): boolean => isGeminiAllowed() && !!geminiKey();

const IMAGE_TIMEOUT_MS = 120_000;

let client: GoogleGenAI | null = null;
export const gemini = (): GoogleGenAI => {
  // Every call to Google gets its client here, so nothing gets past this.
  if (!isGeminiAllowed()) throw new Error(GEMINI_OFF_MESSAGE);
  const apiKey = geminiKey();
  if (!apiKey) throw new Error('GOOGLE_AI_API_KEY is not configured');
  // The Referer is what a key restricted to our website is checked against.
  client ??= new GoogleGenAI({
    apiKey,
    httpOptions: { timeout: IMAGE_TIMEOUT_MS, headers: { Referer: process.env.FRONTEND_URL || 'https://balkanestateai.com' } },
  });
  return client;
};
