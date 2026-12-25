import { describe, expect, it } from 'vitest';
import {
  CARD_COLORS,
  MAX_STACKED_CARDS,
  cardColor,
  formatCardPrice,
  isNewListing,
  stackBottomPadding,
} from '../domain/stackedCard';

describe('stacked card rules', () => {
  it('prices in $ for USD and in € otherwise', () => {
    expect(formatCardPrice(1500, 'USD')).toBe(`$${(1500).toLocaleString()}`);
    expect(formatCardPrice(250000)).toBe(`€${(250000).toLocaleString()}`);
    expect(formatCardPrice(90, 'EUR')).toBe('€90');
  });

  it('calls a listing new for seven days', () => {
    const now = Date.UTC(2024, 5, 21);
    const day = 24 * 60 * 60 * 1000;
    expect(isNewListing(now - 6 * day, now)).toBe(true);
    expect(isNewListing(now - 7 * day, now)).toBe(false);
  });

  it('leaves 25px per card after the first, plus 48px, below at most six cards', () => {
    expect(stackBottomPadding(0)).toBe(48);
    expect(stackBottomPadding(1)).toBe(48);
    expect(stackBottomPadding(3)).toBe(98);
    expect(stackBottomPadding(9)).toBe((MAX_STACKED_CARDS - 1) * 25 + 48);
  });

  it('cycles the glow colours', () => {
    expect(cardColor(0)).toBe(CARD_COLORS[0]);
    expect(cardColor(CARD_COLORS.length + 1)).toBe(CARD_COLORS[1]);
  });
});
