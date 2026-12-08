/**
 * The Gemini API key, read from one place.
 *
 * The key has gone by two names: GOOGLE_AI_API_KEY (what the AI features read)
 * and GEMINI_API_KEY (what the production start-up check required). A server
 * with a new key under one name and an old, revoked key under the other kept
 * using the old one. Every reader now goes through here: GOOGLE_AI_API_KEY
 * first, GEMINI_API_KEY when it is the only one set.
 */
export const GEMINI_KEY_NAMES = ['GOOGLE_AI_API_KEY', 'GEMINI_API_KEY'] as const;

export const getGeminiApiKey = (): string | undefined =>
  process.env.GOOGLE_AI_API_KEY?.trim() || process.env.GEMINI_API_KEY?.trim() || undefined;

export const isGeminiKeyConfigured = (): boolean => !!getGeminiApiKey();

/**
 * A warning to log at start-up when both names are set to different keys, so
 * it is clear which one the server uses. Never includes the keys themselves.
 */
export const geminiKeyConflictWarning = (): string | undefined => {
  const google = process.env.GOOGLE_AI_API_KEY?.trim();
  const gemini = process.env.GEMINI_API_KEY?.trim();
  if (!google || !gemini || google === gemini) return undefined;
  return 'GOOGLE_AI_API_KEY and GEMINI_API_KEY are set to different keys. ' +
    'The server uses GOOGLE_AI_API_KEY; set both to the same key, or remove GEMINI_API_KEY.';
};
