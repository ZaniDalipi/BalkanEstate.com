import { describe, it, expect } from 'vitest';
import { canReimaginePhoto } from '../presentation/canReimaginePhoto';
import { buildImageProxyUrl } from '@/src/infrastructure/media/mediaConfig';

const FEED = 'https://feeds.example.com/photos/123/living.jpg';
const LISTING = { kind: 'property', id: '64b7f0c2a1b2c3d4e5f60718' } as const;

describe('canReimaginePhoto', () => {
  it('allows our own Cloudinary listing photos without a listing id', () => {
    expect(canReimaginePhoto('https://res.cloudinary.com/dh8tbq8wy/image/upload/v1/balkan-estate/listings/p1.jpg')).toBe(true);
  });

  it('allows a feed photo, raw or through our proxy, when the listing is known', () => {
    expect(canReimaginePhoto(FEED, LISTING)).toBe(true);
    expect(canReimaginePhoto(buildImageProxyUrl(FEED, 1600), LISTING)).toBe(true);
  });

  it('allows a feed photo of a development or an import draft', () => {
    expect(canReimaginePhoto(FEED, { kind: 'development', id: 'd1' })).toBe(true);
    expect(canReimaginePhoto(FEED, { kind: 'draft', id: 'x1' })).toBe(true);
  });

  it('refuses a feed photo without an owner', () => {
    expect(canReimaginePhoto(FEED)).toBe(false);
  });

  it('refuses empty, non-http and SVG sources', () => {
    expect(canReimaginePhoto(undefined, LISTING)).toBe(false);
    expect(canReimaginePhoto('data:image/png;base64,AAAA', LISTING)).toBe(false);
    expect(canReimaginePhoto('https://feeds.example.com/logo.svg', LISTING)).toBe(false);
  });
});
