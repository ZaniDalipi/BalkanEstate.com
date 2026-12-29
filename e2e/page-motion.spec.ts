import { test, expect, type Page } from '@playwright/test';

/**
 * How a listing opens on a phone: the tapped photo grows into the gallery, the
 * page never jumps, and going back slides the other way.
 * Logic: src/app/navigation/pageMotion/ (see ARCHITECTURE.md → Page motion).
 */

const PHOTO = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600"><rect width="800" height="600" fill="#38bdf8"/><circle cx="600" cy="150" r="70" fill="#fde047"/><path d="M150 600V330L400 170 650 330V600Z" fill="#f8fafc"/><rect x="350" y="430" width="100" height="170" fill="#b45309"/></svg>`;

const listing = (n: number) => ({
  _id: `6500000000000000000000a${n}`, id: `6500000000000000000000a${n}`,
  sellerId: { _id: '650000000000000000000001', name: 'Ana', email: 'ana@example.com', phone: '+355600000000', role: 'private_seller' },
  status: 'active', listingType: 'sale', title: `Home ${n}`, price: 100000 + n, address: `Street ${n}`, city: 'Tirana', country: 'Albania',
  beds: 2, baths: 1, livingRooms: 1, sqft: 80, yearBuilt: 2010, parking: 1, propertyType: 'apartment', description: 'A bright home.',
  imageUrl: `https://photos.example.com/${n}.svg`, images: [{ url: `https://photos.example.com/${n}.svg`, tag: 'exterior' }],
  lat: 41.33, lng: 19.82, amenities: [], materials: [], specialFeatures: [], createdAt: '2026-12-01T00:00:00Z', lastRenewed: '2026-12-01T00:00:00Z',
});

async function openHome(page: Page) {
  const listings = [1, 2, 3, 4].map(listing);
  await page.route((url) => !['localhost', '127.0.0.1'].includes(url.hostname), (r) => r.abort());
  await page.route(/photos\.example\.com|\/api\/image-proxy/, (r) => r.fulfill({ contentType: 'image/svg+xml', headers: { 'access-control-allow-origin': '*' }, body: PHOTO }));
  // The API only: the dev server's own modules also live in folders named `api`.
  await page.route((url) => url.pathname.startsWith('/api/') && !url.pathname.includes('image-proxy'), (r) => {
    const { pathname } = new URL(r.request().url());
    // The API is on another port, so its answers need CORS headers.
    const headers = {
      'access-control-allow-origin': new URL(page.url()).origin, 'access-control-allow-credentials': 'true',
      'access-control-allow-headers': 'content-type,authorization,x-csrf-token,x-requested-with', 'access-control-allow-methods': '*',
    };
    if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers });
    if (/\/properties\/[0-9a-f]{24}$/.test(pathname)) return r.fulfill({ headers, json: { property: listings.find((l) => pathname.endsWith(l.id)) } });
    if (/\/properties/.test(pathname)) return r.fulfill({ headers, json: { properties: listings, pagination: { page: 1, limit: 20, total: 4, pages: 1 } } });
    return r.fulfill({ status: 404, headers, json: { message: 'Not found' } });
  });
  await page.addInitScript(() => {
    localStorage.setItem('balkanestate_visited', 'true');
    // Every entrance the page wrapper is given, as it is given.
    const seen: string[] = [];
    Object.assign(window, { __motions: seen });
    new MutationObserver((records) => records.forEach(({ target }) => {
      const motion = (target as HTMLElement).dataset?.motion;
      if (motion) seen.push(motion);
    })).observe(document, { subtree: true, attributes: true, attributeFilter: ['data-motion'] });
    new MutationObserver((records) => records.forEach((r) => r.addedNodes.forEach((n) => {
      if (n instanceof HTMLElement && 'photoFlight' in n.dataset) seen.push('photo-layer');
    }))).observe(document, { subtree: true, childList: true });
  });
  await page.goto('/en');
  const card = page.getByRole('article', { name: /^Home 1,/ }).first();
  await card.scrollIntoViewIfNeeded();
  await expect(card.getByRole('img', { name: /Home 1/ }).first()).toBeVisible();
  return card;
}

const motions = (page: Page) => page.evaluate(() => (window as unknown as { __motions: string[] }).__motions);

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test('the tapped photo flies into the listing, and back slides out', async ({ page }) => {
    const card = await openHome(page);
    await card.click();
    await expect(page.locator('[data-photo-target]')).toBeVisible({ timeout: 20000 });
    await expect.poll(() => motions(page)).toContain('photo-layer');
    expect(await motions(page)).toContain('photo');
    // The flying photo removes itself, and nothing stays transformed.
    await expect(page.locator('[data-photo-flight]')).toHaveCount(0, { timeout: 5000 });
    await expect(page.locator('.be-page-fade')).toHaveCSS('transform', 'none');

    await page.getByRole('button', { name: /back/i }).first().click();
    await expect.poll(() => motions(page)).toContain('back');
    await expect(page.locator('.be-page-fade')).not.toHaveAttribute('data-bars', /.*/);
  });

  test('reduced motion opens the listing with nothing moving', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const card = await openHome(page);
    await card.click();
    await expect(page.locator('[data-photo-target]')).toBeVisible({ timeout: 20000 });
    expect(await motions(page)).not.toContain('photo-layer');
    await expect(page.locator('.be-page-fade')).toHaveCSS('animation-name', 'none');
  });
});

test.describe('on a desktop', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test('a page only fades in, it does not slide', async ({ page, isMobile }) => {
    test.skip(isMobile, 'the desktop layout');
    await openHome(page);
    await page.getByRole('button', { name: 'Buy Property' }).click();
    await expect.poll(() => motions(page)).toContain('forward');
    await expect(page.locator('.be-page-fade')).toHaveCSS('animation-name', 'be-page-enter');
  });
});
