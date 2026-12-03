import { describe, it, expect } from 'vitest';
import { downloadFileName, isLimitMessage, isQuotaExhausted, isUnlimited, stylesFor } from '../domain/roomStyler';
import { EXTERIOR_STYLE_OPTIONS, ROOM_STYLE_OPTIONS } from '../domain/roomStyles';

const usage = (limit: number, remaining: number) => ({ used: 0, limit, remaining, resetDate: '', isPremium: false });

describe('room styler rules', () => {
  it('picks the style set for the mode', () => {
    expect(stylesFor('interior')).toBe(ROOM_STYLE_OPTIONS);
    expect(stylesFor('exterior')).toBe(EXTERIOR_STYLE_OPTIONS);
    expect(EXTERIOR_STYLE_OPTIONS.every(s => s.id.startsWith('ext-'))).toBe(true);
  });

  it('reads the quota', () => {
    expect(isUnlimited(usage(-1, -1))).toBe(true);
    expect(isUnlimited(undefined)).toBe(false);
    expect(isQuotaExhausted(usage(5, 0))).toBe(true);
    expect(isQuotaExhausted(usage(5, 1))).toBe(false);
    expect(isQuotaExhausted(usage(-1, -1))).toBe(false);
    expect(isQuotaExhausted(undefined)).toBe(false);
  });

  it('recognises a limit message', () => {
    expect(isLimitMessage('Monthly LIMIT reached')).toBe(true);
    expect(isLimitMessage('Server error')).toBe(false);
    expect(isLimitMessage(null)).toBe(false);
  });

  it('names the download after the style and image type', () => {
    expect(downloadFileName('data:image/jpeg;base64,AA', 'modern')).toBe('balkanestate-modern.jpg');
    expect(downloadFileName('data:image/webp;base64,AA', 'modern')).toBe('balkanestate-modern.webp');
    expect(downloadFileName('blob:xyz', 'modern')).toBe('balkanestate-modern.png');
  });
});
