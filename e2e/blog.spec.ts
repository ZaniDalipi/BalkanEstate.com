/**
 * Blog — end to end against a local API:
 *   admin creates and publishes an article (API) → it shows in /blog →
 *   the article page renders with its SEO tags → the view is counted once →
 *   the article is deleted again.
 *
 * Needs an admin account: E2E_ADMIN_EMAIL / E2E_ADMIN_PASSWORD (for a local
 * database seeded with `npm run seed:dev-admin`). Skips without them.
 */
import { test, expect, type APIRequestContext } from '@playwright/test';

const API = process.env.E2E_API_URL || 'http://localhost:5001/api';
const email = process.env.E2E_ADMIN_EMAIL;
const password = process.env.E2E_ADMIN_PASSWORD;

const unique = `E2E blog ${Date.now()}`;
let articleId = '';
let slug = '';

const adminToken = async (request: APIRequestContext): Promise<string> => {
  const login = await request.post(`${API}/auth/login`, { data: { email, password } });
  expect(login.status()).toBe(200);
  return (await login.json()).accessToken as string;
};

test.describe('Blog', () => {
  test.skip(!email || !password, 'Set E2E_ADMIN_EMAIL / E2E_ADMIN_PASSWORD to run the blog flow');

  test.beforeAll(async ({ request }) => {
    const token = await adminToken(request);
    const created = await request.post(`${API}/admin/articles`, {
      headers: { Authorization: `Bearer ${token}` },
      data: {
        title: unique,
        excerpt: 'An end-to-end test article about Tirana apartments.',
        content: '<p>Body of the end-to-end article.</p><script>window.__xss = 1</script>',
        category: 'market', tags: ['e2e'], country: 'Albania', countryCode: 'AL', status: 'published',
      },
    });
    expect(created.status()).toBe(201);
    const { article } = await created.json();
    articleId = String(article._id);
    slug = String(article.slug);
  });

  test.afterAll(async ({ request }) => {
    if (!articleId) return;
    const token = await adminToken(request);
    await request.delete(`${API}/admin/articles/${articleId}`, { headers: { Authorization: `Bearer ${token}` } });
  });

  test('lists the article, opens it with SEO tags and counts one view', async ({ page, request }) => {
    await page.goto('/en/blog');
    const card = page.getByText(unique).first();
    await expect(card).toBeVisible({ timeout: 15000 });

    await page.goto(`/en/blog/${slug}`);
    await expect(page.getByRole('heading', { level: 1, name: unique })).toBeVisible();
    await expect(page.getByText('Body of the end-to-end article.')).toBeVisible();
    // Sanitised: the script in the body never ran.
    expect(await page.evaluate(() => (window as unknown as { __xss?: number }).__xss)).toBeUndefined();
    await expect(page).toHaveTitle(`${unique} | BalkanEstate Blog`);
    await expect(page.locator('meta[property="og:type"]')).toHaveAttribute('content', 'article');

    // The view is counted (needs the CSRF header) — once per session.
    await expect.poll(async () => {
      const res = await request.get(`${API}/articles/${slug}`);
      return (await res.json()).article.viewCount;
    }, { timeout: 10000 }).toBe(1);
    await page.reload();
    await expect(page.getByRole('heading', { level: 1, name: unique })).toBeVisible();
    await page.waitForTimeout(1000);
    const after = await request.get(`${API}/articles/${slug}`);
    expect((await after.json()).article.viewCount).toBe(1);
  });

  test('filters the list by tag from the article page', async ({ page }) => {
    await page.goto(`/en/blog/${slug}`);
    // The tag also shows on related-article cards; use the article's own (first) one.
    await page.getByRole('button', { name: '#e2e' }).first().click();
    await expect(page).toHaveURL(/\/en\/blog\/?$/);
    await expect(page.getByText(unique).first()).toBeVisible({ timeout: 15000 });
  });
});
