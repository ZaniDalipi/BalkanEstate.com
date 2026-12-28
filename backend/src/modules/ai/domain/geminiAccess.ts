/** Where Gemini may be called. It costs money per call, so never from a developer's machine. */
const ALLOWED_MODES = ['production', 'staging', 'test'];

/** A missing or unknown NODE_ENV counts as development, as in config/loadEnv.ts. Tests use a stand-in for Google. */
export const isGeminiAllowed = (env: NodeJS.ProcessEnv = process.env): boolean => ALLOWED_MODES.includes(env.NODE_ENV ?? '');

export const GEMINI_OFF_MESSAGE = 'Gemini is switched off in development';
