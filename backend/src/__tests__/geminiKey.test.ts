process.env.SKIP_TEST_DB = 'true';

import { getGeminiApiKey, isGeminiKeyConfigured, geminiKeyConflictWarning } from '../config/geminiKey';
import { geminiFailureReason } from '../services/geminiService';

describe('Gemini API key, read from one place', () => {
  const saved = { ...process.env };
  afterEach(() => {
    process.env = { ...saved };
  });
  const set = (google?: string, gemini?: string) => {
    delete process.env.GOOGLE_AI_API_KEY;
    delete process.env.GEMINI_API_KEY;
    if (google !== undefined) process.env.GOOGLE_AI_API_KEY = google;
    if (gemini !== undefined) process.env.GEMINI_API_KEY = gemini;
  };

  it('uses GOOGLE_AI_API_KEY first', () => {
    set('new', 'old');
    expect(getGeminiApiKey()).toBe('new');
  });

  it('uses GEMINI_API_KEY when it is the only one set', () => {
    set(undefined, 'only');
    expect(getGeminiApiKey()).toBe('only');
    expect(isGeminiKeyConfigured()).toBe(true);
  });

  it('treats a blank value as not set', () => {
    set('  ', undefined);
    expect(isGeminiKeyConfigured()).toBe(false);
  });

  it('warns, without naming the keys, when the two names hold different keys', () => {
    set('aaa', 'bbb');
    const warning = geminiKeyConflictWarning();
    expect(warning).toMatch(/different keys/);
    expect(warning).not.toMatch(/aaa|bbb/);
    set('same', 'same');
    expect(geminiKeyConflictWarning()).toBeUndefined();
  });
});

describe('geminiFailureReason', () => {
  it('looks through a wrapped error to Google\'s own', () => {
    const google = Object.assign(new Error('Your API key was reported as leaked. Please use another API key.'), { status: 403 });
    const wrapped = Object.assign(new Error('Could not retrieve neighborhood insights'), { cause: google });
    expect(geminiFailureReason(wrapped)).toBe('auth');
  });
});
