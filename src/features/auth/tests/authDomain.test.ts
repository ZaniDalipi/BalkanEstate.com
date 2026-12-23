import { describe, expect, it } from 'vitest';
import { checkPasswordRequirements, findSequentialCharacters, getCommonPasswordMatch, meetsAllRequirements } from '../domain/passwordRules';
import { phoneDigits, validateEmail, validatePassword, validatePhone } from '../domain/authValidation';
import { NO_OAUTH_PROVIDERS, readOAuthProviders } from '../domain/oauthProviders';
import { isEmbeddedWebView } from '../domain/embeddedWebView';

describe('password rules', () => {
  it('finds the first three-character run, any case, including keyboard rows', () => {
    expect(findSequentialCharacters('Xx123yy')).toBe('123');
    expect(findSequentialCharacters('zzABCzz')).toBe('abc');
    expect(findSequentialCharacters('pQWEr')).toBe('qwe');
    expect(findSequentialCharacters('Vjosa!Lumi9')).toBeNull();
  });

  it('finds a common password inside a longer one', () => {
    expect(getCommonPasswordMatch('MyPassword!')).toBe('password');
    expect(getCommonPasswordMatch('Vjosa!Lumi9')).toBeNull();
  });

  it('checks every rule and passes a strong password', () => {
    const strong = checkPasswordRequirements('Vjosa!Lumi9');
    expect(strong).toEqual({
      minLength: true, hasUppercase: true, hasLowercase: true, hasNumber: true,
      hasSpecialChar: true, noSequential: true, notCommon: true,
    });
    expect(meetsAllRequirements(strong)).toBe(true);
    expect(meetsAllRequirements(checkPasswordRequirements('short'))).toBe(false);
  });

  it('counts the same special characters as before', () => {
    for (const ch of '!@#$%^&*()_+-=[]{};\':"\\|,.<>/?') {
      expect(checkPasswordRequirements(`a${ch}`).hasSpecialChar).toBe(true);
    }
    expect(checkPasswordRequirements('a~`').hasSpecialChar).toBe(false);
  });
});

describe('auth validation (English without a translator)', () => {
  it('email', () => {
    expect(validateEmail(' ')).toBe('Please enter your email address');
    expect(validateEmail('ana@')).toBe('Please enter a valid email address');
    expect(validateEmail('ana@example.com')).toBeNull();
  });

  it('phone', () => {
    expect(phoneDigits('(044) 98-76 54')).toBe('044987654');
    expect(validatePhone('+383', '')).toBe('Phone number is required');
    expect(validatePhone('', '44987654')).toBe('Please select a country code');
    expect(validatePhone('+383', '44a987')).toBe('Phone number must contain only digits');
    expect(validatePhone('+383', '12345')).toBe('Phone number must be between 6 and 12 digits');
    expect(validatePhone('+383', '44 987 654')).toBeNull();
  });

  it('password: the first broken rule', () => {
    expect(validatePassword('Ab1!')).toBe('Password must be at least 8 characters long.');
    expect(validatePassword('vjosa!lumi9')).toBe('Password must contain at least one uppercase letter.');
    // As before: the English fallback does not fill in {{match}} (recorded as an open item).
    expect(validatePassword('Vjosa!Lumi123')).toBe('Password contains sequential characters "{{match}}". Avoid sequences like 123, abc, or qwe.');
    expect(validatePassword('Welcome!9X')).toBe('Password contains a common pattern "{{match}}". Please avoid common words and phrases.');
    expect(validatePassword('Vjosa!Lumi9')).toBeNull();
  });

  it('passes key, English text and values to the translator', () => {
    const calls: unknown[][] = [];
    const t = (...a: unknown[]) => { calls.push(a); return 'translated'; };
    expect(validatePassword('Vjosa!Lumi123', t)).toBe('translated');
    expect(calls[0][0]).toBe('auth:validation.password.sequentialWithMatch');
    expect(calls[0][2]).toEqual({ match: '123' });
  });
});

describe('OAuth providers', () => {
  it('only an explicit true turns a provider on', () => {
    expect(readOAuthProviders({ providers: { google: true, apple: 'true' } })).toEqual({ google: true, apple: false });
    expect(readOAuthProviders(undefined)).toEqual(NO_OAUTH_PROVIDERS);
  });
});

describe('embedded web views', () => {
  it('recognises in-app browsers', () => {
    expect(isEmbeddedWebView('Mozilla/5.0 (iPhone) AppleWebKit/605.1.15 Instagram 300.0')).toBe(true);
    expect(isEmbeddedWebView('Mozilla/5.0 (Linux; Android 13; Pixel 7; wv) AppleWebKit/537.36')).toBe(true);
    expect(isEmbeddedWebView('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148')).toBe(true);
  });

  it('leaves ordinary browsers alone', () => {
    expect(isEmbeddedWebView('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0) AppleWebKit/605.1.15 Version/17.0 Mobile/15E148 Safari/604.1')).toBe(false);
    expect(isEmbeddedWebView('Mozilla/5.0 (Windows NT 10.0) AppleWebKit/537.36 Chrome/120 Safari/537.36')).toBe(false);
    expect(isEmbeddedWebView('')).toBe(false);
  });
});
