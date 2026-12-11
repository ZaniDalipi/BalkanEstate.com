import { describe, expect, it } from 'vitest';
import type { Property } from '@/src/shared/types';
import { cardAmenityChips, cardImages, isNeighbourImage, MAX_CARD_IMAGES, swipeDirection } from '../domain/villaCard';

describe('villaCard domain', () => {
  it('puts the main photo first without repeats and caps the gallery', () => {
    expect(cardImages({ imageUrl: 'a', images: [{ url: 'b' }, { url: 'a' }, { url: '' }] } as Property)).toEqual(['a', 'b']);
    expect(cardImages({ images: [{ url: 'b' }] } as Property)).toEqual(['b']);
    const many = Array.from({ length: 10 }, (_, i) => ({ url: `u${i}` }));
    expect(cardImages({ imageUrl: 'a', images: many } as Property)).toHaveLength(MAX_CARD_IMAGES);
  });

  it('lists at most five amenity chips and ignores non-text amenities', () => {
    const chips = cardAmenityChips({
      hasPool: true, amenities: [null, 3, 'Private SAUNA'], parkingIncluded: true,
    } as unknown as Property);
    expect(chips.map(c => c.fallback)).toEqual(['Pool', 'Sauna', 'Parking']);
    const full = cardAmenityChips({
      hasPool: true, hasGarden: true, amenities: ['sauna', 'wine', 'panoramic'], breakfastIncluded: true,
    } as unknown as Property);
    expect(full).toHaveLength(5);
  });

  it('treats only a clear horizontal drag as a swipe', () => {
    expect(swipeDirection(80, 10)).toBe(1);
    expect(swipeDirection(-80, 10)).toBe(-1);
    expect(swipeDirection(40, 0)).toBe(0);
    expect(swipeDirection(60, 80)).toBe(0);
  });

  it('finds the neighbours on both sides, wrapping round', () => {
    expect(isNeighbourImage(1, 0, 5)).toBe(true);
    expect(isNeighbourImage(4, 0, 5)).toBe(true);
    expect(isNeighbourImage(0, 4, 5)).toBe(true);
    expect(isNeighbourImage(2, 0, 5)).toBe(false);
  });
});
