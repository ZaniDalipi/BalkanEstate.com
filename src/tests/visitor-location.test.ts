import { describe, expect, it } from 'vitest';
import { approximateLocation, visitorLocationResponse } from '@/functions/_visitor-location';
import { onRequestGet } from '@/functions/visitor-location';

describe('visitor location (Cloudflare IP lookup)', () => {
  it('reads latitude and longitude, rounded to about 1 km', () => {
    expect(approximateLocation({ latitude: '42.28456', longitude: '18.84123', city: 'Budva' })).toEqual({ lat: 42.28, lng: 18.84 });
    expect(approximateLocation({ latitude: 41.99646, longitude: 21.43141 })).toEqual({ lat: 42, lng: 21.43 });
  });

  it('gives nothing when Cloudflare has no usable answer', () => {
    for (const cf of [undefined, null, {}, { latitude: 'x', longitude: '1' }, { latitude: '95', longitude: '1' }, { latitude: '0', longitude: '0' }]) {
      expect(approximateLocation(cf)).toBeNull();
    }
  });

  it('answers each visitor privately, never cached', async () => {
    const res = await onRequestGet({ request: { cf: { latitude: '44.8', longitude: '20.47' } } });
    expect(await res.json()).toEqual({ location: { lat: 44.8, lng: 20.47 } });
    expect(res.headers.get('Cache-Control')).toBe('private, no-store');
    expect(await visitorLocationResponse(undefined).json()).toEqual({ location: null });
  });
});
