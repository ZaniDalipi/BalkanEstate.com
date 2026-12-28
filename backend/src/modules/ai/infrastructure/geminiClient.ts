import { GoogleGenAI, type Content, type Schema } from '@google/genai';
import { withTextModel } from '../../../services/geminiModels';
import { GEMINI_OFF_MESSAGE, isGeminiAllowed } from '../domain/geminiAccess';
import { recordTokens, takeGeminiCall } from './geminiGuard';
import { retryWithBackoff } from './geminiRetry';

/** The key stays on the server. GEMINI_API_KEY is the older name of the same setting. */
const geminiKey = (): string | undefined => process.env.GOOGLE_AI_API_KEY || process.env.GEMINI_API_KEY;
/** False in development, key or not. */
export const isGeminiConfigured = (): boolean => isGeminiAllowed() && !!geminiKey();

const IMAGE_TIMEOUT_MS = 120_000;
const TEXT_TIMEOUT_MS = 45_000;
const TEXT_RETRIES = 2;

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

export interface GeminiRequest {
  /** The account that pays for the call out of its daily share; "site" for our own jobs. */
  account: string;
  /** Our instructions. Never put text from a person or a listing in here. */
  instructions: string;
  /** What people wrote and what listings say. */
  input: string | Content[];
  maxOutputTokens: number;
  /** The shape of a JSON answer; plain text without it. */
  schema?: Schema;
}

const asContents = (input: string | Content[]): Content[] =>
  typeof input === 'string' ? [{ role: 'user', parts: [{ text: input }] }] : input;

/** The one place that asks Google for text. */
export const askGemini = async ({ account, instructions, input, maxOutputTokens, schema }: GeminiRequest): Promise<string> => {
  const google = gemini();
  await takeGeminiCall('text', account);
  const answer = await withTextModel((model) => retryWithBackoff(() => google.models.generateContent({
    model,
    contents: asContents(input),
    config: {
      systemInstruction: instructions,
      maxOutputTokens,
      httpOptions: { timeout: TEXT_TIMEOUT_MS },
      ...(schema && { responseMimeType: 'application/json', responseSchema: schema }),
    },
  }), TEXT_RETRIES));
  await recordTokens('text', answer.usageMetadata?.totalTokenCount ?? 0);
  const text = answer.text?.trim();
  if (!text) throw new Error('Google AI returned no text');
  return text;
};
