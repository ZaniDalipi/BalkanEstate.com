import { test, expect, type Page } from '@playwright/test';

/**
 * "Explore the Balkans" on the home page. Only the two market-overview calls
 * are answered here (fixed numbers); everything else is the real app.
 */
const place = (slug: string, name: string, count: number) => ({ slug, name, count, indexableCount: count, indexable: true });
const country = (code: string, slug: string, name: string, count: number, cities = [] as ReturnType<typeof place>[]) =>
  ({ ...place(slug, name, count), code, cities });
const HUBS: Record<string, unknown> = {
  sale: { deal: 'sale', generatedAt: '2026-01-01T00:00:00Z', countries: [
    country('MK', 'north-macedonia', 'North Macedonia', 412, [place('skopje', 'Skopje', 260)]),
    country('AL', 'albania', 'Albania', 980, [place('tirana', 'Tirana', 500)]),
  ] },
  rent: { deal: 'rent', generatedAt: '2026-01-01T00:00:00Z', countries: [country('MK', 'north-macedonia', 'North Macedonia', 88, [place('skopje', 'Skopje', 80)])] },
};

const figures = (priceMedian: number | null, pricePerSqmMedian: number | null) =>
  ({ listingCount: 40, pricedCount: 30, priceMedian, pricePerSqmMedian, pricePerSqmCount: pricePerSqmMedian ? 20 : 0 });
const PRICES = { generatedAt: '2026-12-01T00:00:00Z', minSample: 5, countries: [{
  slug: 'north-macedonia', name: 'North Macedonia', code: 'MK', sale: figures(90000, 1200), rent: figures(400, null),
  cities: [{ slug: 'skopje', name: 'Skopje', sale: figures(120000, 1500), rent: figures(450, null) }],
}] };

const MAP = 'svg[aria-label^="Map of"]';
const viewBox = async (page: Page) => (await page.locator(MAP).getAttribute('viewBox'))!.split(' ').map(Number);

async function openExplorer(page: Page, path = '/en') {
  await page.route('**/api/market-pages/*', (route) => route.fulfill({ json: HUBS[route.request().url().split('/').pop() as string] }));
  await page.route('**/api/market-prices', (route) => route.fulfill({ json: PRICES }));
  await page.goto(path);
  const section = page.locator('section[aria-labelledby="balkan-explorer-title"]');
  await section.locator(MAP).waitFor({ state: 'attached', timeout: 30000 });
  // The zoom buttons come with the live map only (the loading stand-in draws the same map without them).
  await section.getByRole('button', { name: 'Zoom in' }).waitFor({ state: 'attached', timeout: 30000 });
  await section.scrollIntoViewIfNeeded();
  return section;
}

test.describe('Balkan explorer', () => {
  // The explorer is for tablets and desktops; the phone project checks that it stays out (below).
  test.beforeEach(({}, testInfo) => { test.skip(testInfo.project.name === 'mobile-chrome', 'not shown on phones'); });

  test('selecting a country shows its real numbers and Search opens a shareable URL', async ({ page }) => {
    const section = await openExplorer(page);
    await expect(section.getByRole('group', { name: 'Choose a country' }).getByRole('button')).toHaveCount(10);
    await section.getByRole('button', { name: /^North Macedonia/ }).click();
    await expect(section.getByRole('heading', { level: 3, name: /North Macedonia/ })).toBeVisible();
    await expect(section.getByText('For sale').locator('..')).toContainText('412');
    await expect(section.getByLabel('Country', { exact: true })).toHaveValue('north-macedonia');

    await section.getByLabel('City').selectOption('Skopje');
    await section.getByLabel('Property type').selectOption('apartment');
    await section.getByRole('button', { name: 'Search' }).click();
    await expect(page).toHaveURL(/\/en\/search\?country=north-macedonia&city=Skopje&propertyType=apartment$/);
    await page.reload();
    await expect(page).toHaveURL(/country=north-macedonia&city=Skopje&propertyType=apartment/);
  });

  test('rent goes to /rentals with the same parameters', async ({ page }) => {
    const section = await openExplorer(page);
    await section.getByRole('radio', { name: 'Rent' }).click();
    await section.getByLabel('Country', { exact: true }).selectOption('albania');
    await section.getByRole('button', { name: 'Search' }).click();
    await expect(page).toHaveURL(/\/en\/rentals\?country=albania$/);
  });

  test('a country with no listings says so, and Escape resets the map', async ({ page }) => {
    const section = await openExplorer(page);
    await section.getByRole('button', { name: /^Serbia/ }).click();
    await expect(section.getByText('No properties listed in Serbia yet')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(section.getByLabel('Country', { exact: true })).toHaveValue('');
  });

  test('has no horizontal overflow at the smallest width it is shown at (768px), and the chips wrap', async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 1024 });
    const section = await openExplorer(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    const group = section.getByRole('group', { name: 'Choose a country' });
    await expect(group).not.toHaveCSS('overflow-x', 'auto');
    expect(await group.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  });

  test('a city dot is reachable by keyboard, its dialog shows the typical price, and focus comes back', async ({ page }) => {
    const section = await openExplorer(page);
    await section.getByRole('group', { name: 'Choose a country' }).getByRole('button', { name: /^North Macedonia/ }).click();
    const cities = section.getByRole('group', { name: 'Cities in North Macedonia' });
    const first = cities.locator('[tabindex="0"]');
    await expect(first).toHaveCount(1);
    await first.focus();
    await page.keyboard.press('ArrowDown');
    await expect(cities.locator('[tabindex="0"]')).toHaveCount(1);
    const skopje = cities.getByRole('button', { name: /^Skopje, properties/ });
    await skopje.focus();
    await page.keyboard.press('Enter');
    const dialog = section.getByRole('dialog', { name: 'Search in Skopje?' });
    await expect(dialog).toContainText('Typical asking price: €120,000');
    await expect(dialog).toContainText('€1,500/m²');
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(skopje).toBeFocused();
  });

  test('the chosen country is in the address bar, and a shared link opens on it', async ({ page }) => {
    const section = await openExplorer(page);
    await section.getByRole('group', { name: 'Choose a country' }).getByRole('button', { name: /^Albania/ }).click();
    await expect(page).toHaveURL(/\/en\/?\?country=albania$/);
    const shared = await openExplorer(page, '/en?country=north-macedonia');
    await expect(shared.getByRole('heading', { level: 3, name: /North Macedonia/ })).toBeVisible();
    await expect(shared).toBeInViewport();
  });

  test('zooms with the buttons and the wheel pinch, and Reset brings the whole map back', async ({ page }) => {
    const section = await openExplorer(page);
    const [, , startW] = await viewBox(page);
    await section.getByRole('button', { name: 'Zoom in' }).click();
    await expect.poll(async () => (await viewBox(page))[2]).toBeLessThan(startW * 0.7);
    const box = (await section.locator(MAP).boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    const before = (await viewBox(page))[2];
    await page.keyboard.down('Control');
    await page.mouse.wheel(0, -200);
    await page.keyboard.up('Control');
    await expect.poll(async () => (await viewBox(page))[2]).toBeLessThan(before);
    await section.getByRole('button', { name: 'Reset map view' }).click();
    await expect.poll(async () => (await viewBox(page))[2]).toBeCloseTo(startW, 0);
  });
});

test.describe('Balkan explorer on a touch tablet', () => {
  test.use({ viewport: { width: 820, height: 1180 }, hasTouch: true, isMobile: true });
  test.beforeEach(({}, testInfo) => { test.skip(testInfo.project.name === 'mobile-chrome', 'runs once, in the tablet viewport above'); });

  test('pinches to zoom and drags with one finger once zoomed', async ({ page }) => {
    const section = await openExplorer(page);
    const map = section.locator(MAP);
    // The cookie banner can sit over the map: answer it, then centre the map.
    const reject = page.getByRole('button', { name: 'Reject All' });
    if (await reject.isVisible().catch(() => false)) await reject.click();
    await map.evaluate((svg) => svg.scrollIntoView({ block: 'center' }));
    // Let the page settle (the hero above loads late and moves the map): the fingers must land on the map.
    const centre = async () => map.evaluate((svg) => {
      const r = svg.getBoundingClientRect();
      const x = r.left + r.width / 2;
      const y = r.top + r.height / 2;
      return { x, y, onMap: !!svg.parentElement?.contains(document.elementFromPoint(x, y)) };
    });
    await expect.poll(async () => {
      const a = await centre();
      await page.waitForTimeout(400);
      const b = await centre();
      return a.onMap && b.onMap && Math.abs(a.y - b.y) < 0.5;
    }, { timeout: 15000 }).toBe(true);
    const { x: cx, y: cy } = await centre();
    const cdp = await page.context().newCDPSession(page);
    const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', points: Array<[number, number]>) =>
      cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y], id) => ({ x, y, id })) });
    const [, , startW] = await viewBox(page);
    await touch('touchStart', [[cx - 30, cy], [cx + 30, cy]]);
    for (let d = 40; d <= 110; d += 10) await touch('touchMove', [[cx - d, cy], [cx + d, cy]]);
    await touch('touchEnd', []);
    await expect.poll(async () => (await viewBox(page))[2]).toBeLessThan(startW * 0.5);

    const zoomed = await viewBox(page);
    await touch('touchStart', [[cx, cy]]);
    for (let dx = 10; dx <= 80; dx += 10) await touch('touchMove', [[cx + dx, cy]]);
    await touch('touchEnd', []);
    await expect.poll(async () => (await viewBox(page))[0]).toBeLessThan(zoomed[0]);
    await expect(section.getByRole('button', { name: 'Reset map view' })).toBeVisible();
  });
});

test.describe('Balkan explorer on phones', () => {
  for (const viewport of [{ width: 320, height: 640 }, { width: 393, height: 851 }, { width: 844, height: 390 }]) {
    test(`is not shown at ${viewport.width}×${viewport.height}, and its numbers are not fetched`, async ({ page }) => {
      const hubRequests: string[] = [];
      await page.route('**/api/market-pages/*', (route) => { hubRequests.push(route.request().url()); return route.fulfill({ json: HUBS.sale }); });
      await page.setViewportSize(viewport);
      await page.goto('/en');
      await page.getByRole('heading', { level: 1 }).first().waitFor({ timeout: 30000 });
      await page.waitForTimeout(3000);
      await expect(page.locator('section[aria-labelledby="balkan-explorer-title"]')).toHaveCount(0);
      expect(hubRequests).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    });
  }
});
