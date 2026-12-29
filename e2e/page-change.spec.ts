import { test, expect, type Page } from '@playwright/test';

/**
 * How pages change on a phone: a tap puts up a white screen with the circle,
 * then the next page appears once, complete.
 * Logic: src/app/navigation/pageCover/ (see ARCHITECTURE.md → Page changes).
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

async function openResults(page: Page) {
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
    // Each time the cover goes up and comes down, with what the page then shows.
    const seen: string[] = [];
    Object.assign(window, { __covers: seen });
    const isCover = (node: Node) => node instanceof HTMLElement && node.dataset.testid === 'page-cover';
    new MutationObserver((records) => records.forEach((record) => {
      if (Array.from(record.addedNodes).some(isCover)) seen.push('up');
      if (!Array.from(record.removedNodes).some(isCover)) return;
      const photos = Array.from(document.images).filter((img) => {
        const { top, width } = img.getBoundingClientRect();
        return width > 100 && top >= 0 && top < window.innerHeight;
      });
      seen.push(photos.length > 0 && photos.every((img) => img.complete) ? 'down, photos in place' : 'down');
    })).observe(document, { subtree: true, childList: true });
  });
  await page.goto('/en/search');
  // Phones open on the map.
  if ((page.viewportSize()?.width ?? 0) < 1024) await page.getByRole('tab', { name: 'List' }).click({ timeout: 15000 });
  const card = page.getByRole('article', { name: /^Home 1,/ }).first();
  await card.scrollIntoViewIfNeeded();
  await expect(card.getByRole('img', { name: /Home 1/ }).first()).toBeVisible();
  return card;
}

const covers = (page: Page) => page.evaluate(() => (window as unknown as { __covers: string[] }).__covers);

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test('a listing and the way back each appear once, complete', async ({ page }) => {
    const card = await openResults(page);
    await card.click();
    await expect.poll(() => covers(page)).toEqual(['up', 'down, photos in place']);
    await expect(page.getByText('Call', { exact: true }).first()).toBeVisible();

    await page.getByRole('button', { name: /back/i }).first().click();
    await expect.poll(() => covers(page)).toEqual(['up', 'down, photos in place', 'up', 'down, photos in place']);
    await expect(page.getByRole('article', { name: /^Home 1,/ }).first()).toBeVisible();
  });
});

test.describe('every page', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test('is covered on opening and on the browser\'s own way back', async ({ page }) => {
    await openResults(page);
    await page.goto('/en/about');
    const from = (await covers(page)).length;
    for (const [index, path] of ['terms', 'contact', 'privacy'].entries()) {
      await page.locator(`footer a[href*="/${path}"]`).first().click();
      await expect(page).toHaveURL(new RegExp(`/en/${path}`));
      await expect(page.getByTestId('page-cover')).toHaveCount(0);
      expect((await covers(page)).slice(from).filter((step) => step === 'up')).toHaveLength(index * 2 + 1);
      await page.goBack();
      await expect(page).toHaveURL(/\/en\/about/);
      await expect(page.getByTestId('page-cover')).toHaveCount(0);
      expect((await covers(page)).slice(from).filter((step) => step === 'up')).toHaveLength(index * 2 + 2);
    }
  });
});

test.describe('on a desktop', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test('a page fades in and nothing covers it', async ({ page, isMobile }) => {
    test.skip(isMobile, 'the desktop layout');
    await openResults(page);
    await page.goto('/en');
    await page.getByRole('button', { name: 'Buy Property' }).click();
    await expect(page).toHaveURL(/\/en\/search/);
    await expect(page.locator('.be-page-fade')).toHaveCSS('animation-name', 'be-page-enter');
    expect(await covers(page)).toEqual([]);
  });
});
