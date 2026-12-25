import { describe, expect, it } from 'vitest';
import { listingShareLinks, viberChatUrl, VIBER_FALLBACK_URL, whatsappNumber } from '../domain/contactLinks';

describe('contact links', () => {
  it('cleans the phone for WhatsApp (keeping +) and for Viber (dropping it)', () => {
    expect(whatsappNumber('+355 (69) 123-4567')).toBe('+355691234567');
    expect(viberChatUrl('+355 (69) 123-4567')).toBe('viber://chat?number=355691234567');
    expect(VIBER_FALLBACK_URL).toBe('https://www.viber.com/');
  });

  it('builds the share menu links', () => {
    expect(listingShareLinks('https://x.test/p?a=1', 'Flat & view')).toEqual({
      facebook: 'https://www.facebook.com/sharer/sharer.php?u=https%3A%2F%2Fx.test%2Fp%3Fa%3D1',
      twitter: 'https://twitter.com/intent/tweet?url=https%3A%2F%2Fx.test%2Fp%3Fa%3D1&text=Flat%20%26%20view',
      whatsapp: 'https://wa.me/?text=Flat%20%26%20view%20https%3A%2F%2Fx.test%2Fp%3Fa%3D1',
    });
  });
});
