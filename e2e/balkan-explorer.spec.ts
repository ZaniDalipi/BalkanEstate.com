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

async function openExplorer(page: Page) {
  await page.route('**/api/market-pages/*', (route) => route.fulfill({ json: HUBS[route.request().url().split('/').pop() as string] }));
  await page.goto('/en');
  const section = page.locator('section[aria-labelledby="balkan-explorer-title"]');
  await section.locator('svg[role="img"]').waitFor({ state: 'attached', timeout: 30000 });
  await section.scrollIntoViewIfNeeded();
  return section;
}

test.describe('Balkan explorer', () => {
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

  test('has no horizontal overflow at 320px, and the country chips wrap instead of scrolling', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    const section = await openExplorer(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    const group = section.getByRole('group', { name: 'Choose a country' });
    await expect(group).not.toHaveCSS('overflow-x', 'auto');
    expect(await group.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    for (const chip of await group.getByRole('button').all()) {
      const box = await chip.boundingBox();
      expect(box && box.x >= 0 && box.x + box.width <= 320).toBe(true);
    }
  });
});
