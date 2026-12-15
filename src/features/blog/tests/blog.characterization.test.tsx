/**
 * Characterization tests for the blog pages and the admin article manager.
 *
 * Written before the Phase 2 move and kept unchanged after it: they pin what a
 * reader and an admin see, and which requests go to the API (URL + method),
 * through the feature's public API only.
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import BlogPage from '@/src/features/blog/BlogPage.page';
import ArticleManager from '@/src/features/blog/ArticleManager.page';
import { tokenService } from '@/src/infrastructure/api/tokenService';
import { API_URL } from '@/src/infrastructure/api/config';

const nav = vi.hoisted(() => ({ navigate: vi.fn() }));

// Show the English defaults as a reader sees them, with {{values}} filled in.
vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, a?: unknown, b?: Record<string, unknown>) => {
      const text = typeof a === 'string' ? a : (a as { defaultValue?: string } | undefined)?.defaultValue ?? key;
      const vars = (typeof a === 'object' ? a : b) as Record<string, unknown> | undefined;
      return text.replace(/\{\{(\w+)\}\}/g, (_, k: string) => String(vars?.[k] ?? ''));
    },
    i18n: { language: 'en', changeLanguage: vi.fn() },
  }),
  Trans: ({ children }: { children: React.ReactNode }) => children,
  initReactI18next: { type: '3rdParty', init: vi.fn() },
}));
vi.mock('@/src/features/promo', () => ({ AdSlot: () => null }));
vi.mock('@/src/app/router/navigation', () => ({ navigate: nav.navigate, goBack: vi.fn() }));

type Call = { url: string; method: string; headers: Record<string, string> };
let calls: Call[] = [];
let routes: Record<string, () => { status?: number; body?: unknown }>;

const author = { _id: 'u1', name: 'Ada Admin' };
const listItem = (slug: string, over: Record<string, unknown> = {}) => ({
  _id: `id-${slug}`, title: `Title ${slug}`, slug, excerpt: `Excerpt ${slug}`, category: 'market',
  tags: ['prices'], country: 'Albania', author, publishedAt: '2026-03-01T10:00:00.000Z', readTime: 3,
  isFeatured: false, viewCount: 7, ...over,
});

const json = (status: number, body: unknown) =>
  new Response(body === undefined ? null : JSON.stringify(body), {
    status, headers: { 'content-type': 'application/json' },
  });

beforeEach(() => {
  calls = [];
  routes = {
    'GET /articles': () => ({ body: { articles: [listItem('first', { isFeatured: true }), listItem('second')], pagination: { page: 1, limit: 12, total: 2, totalPages: 1 } } }),
    'GET /articles/categories': () => ({ body: { categories: [{ name: 'market', count: 2 }, { name: 'investment', count: 1 }] } }),
    'GET /articles/countries': () => ({ body: { countries: [{ name: 'Albania', count: 2 }] } }),
    'GET /articles/tags': () => ({ body: { tags: ['prices', 'tirana'] } }),
    'GET /articles/first': () => ({ body: { article: { ...listItem('first'), content: '<p>Safe text</p><script>alert(1)</script><img src="x" onerror="alert(2)">', status: 'published', createdAt: '2026-03-01T10:00:00.000Z', updatedAt: '2026-03-05T10:00:00.000Z' } } }),
    'GET /articles/missing': () => ({ status: 404, body: { message: 'Article not found' } }),
    'POST /articles/first/view': () => ({ status: 204 }),
    'GET /health': () => ({ body: { ok: true } }),
    'GET /admin/articles': () => ({ body: { articles: [{ _id: 'a1', title: 'Draft one', category: 'guide', status: 'draft', viewCount: 0 }, { _id: 'a2', title: 'Live one', category: 'market', status: 'published', viewCount: 3, publishedAt: '2026-03-01T10:00:00.000Z' }], pagination: { page: 1, limit: 20, total: 2, totalPages: 1 } } }),
    'PATCH /admin/articles/a1/publish': () => ({ body: { article: {} } }),
    'DELETE /admin/articles/a2': () => ({ body: { message: 'Article deleted' } }),
  };
  vi.mocked(global.fetch).mockImplementation(async (input: RequestInfo | URL, init?: RequestInit) => {
    const full = String(input);
    const method = (init?.method || 'GET').toUpperCase();
    const headers = Object.fromEntries(Object.entries((init?.headers as Record<string, string>) || {}));
    calls.push({ url: full, method, headers });
    const path = full.replace(API_URL, '').split('?')[0];
    const handler = routes[`${method} ${path}`];
    if (!handler) return json(404, { message: `no route ${method} ${path}` });
    const { status = 200, body } = handler();
    return json(status, body);
  });

  // A working sessionStorage (the shared setup stubs it as a no-op).
  const session = new Map<string, string>();
  vi.mocked(window.sessionStorage.getItem).mockImplementation((k: string) => session.get(k) ?? null);
  vi.mocked(window.sessionStorage.setItem).mockImplementation((k: string, v: string) => { session.set(k, v); });
});

afterEach(() => {
  vi.useRealTimers();
  tokenService.clearTokens();
});

const renderAt = (path: string, element: React.ReactElement, routePath: string) => {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <HelmetProvider>
      <QueryClientProvider client={qc}>
        <MemoryRouter initialEntries={[path]}>
          <Routes>
            <Route path={routePath} element={element} />
            <Route path="/blog/:slug" element={element} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    </HelmetProvider>,
  );
};

const requested = (method: string, pathPrefix: string) =>
  calls.filter(c => c.method === method && c.url.replace(API_URL, '').startsWith(pathPrefix));

describe('blog list page', () => {
  it('shows the articles and the facets from the API', async () => {
    renderAt('/blog', <BlogPage />, '/blog');
    expect(await screen.findByText('Title first')).toBeInTheDocument();
    expect(screen.getByText('Title second')).toBeInTheDocument();
    expect((await screen.findAllByText('#prices', { exact: false })).length).toBeGreaterThan(0);
    const list = requested('GET', '/articles?');
    expect(list[0].url).toContain('/articles?page=1&limit=12');
    expect(requested('GET', '/articles/categories')).toHaveLength(1);
    expect(requested('GET', '/articles/countries')).toHaveLength(1);
    expect(requested('GET', '/articles/tags')).toHaveLength(1);
  });

  it('refetches with the chosen category and resets to page 1', async () => {
    renderAt('/blog', <BlogPage />, '/blog');
    await screen.findByText('Title first');
    const investment = await screen.findByRole('button', { name: /investment/i });
    fireEvent.click(investment);
    await waitFor(() => expect(requested('GET', '/articles?').some(c => c.url.includes('category=investment'))).toBe(true));
    const last = requested('GET', '/articles?').at(-1)!;
    expect(last.url).toContain('category=investment');
    expect(last.url).toContain('page=1');
  });

  it('debounces the search box before asking the API', async () => {
    renderAt('/blog', <BlogPage />, '/blog');
    await screen.findByText('Title first');
    const before = requested('GET', '/articles?').length;
    fireEvent.change(screen.getByPlaceholderText('Search articles…'), { target: { value: '  tirana ' } });
    expect(requested('GET', '/articles?').length).toBe(before);
    await waitFor(() => expect(requested('GET', '/articles?').some(c => c.url.includes('search=tirana'))).toBe(true), { timeout: 2000 });
  });

  it('retries a server error twice, then shows the error message', async () => {
    routes['GET /articles'] = () => ({ status: 500, body: { message: 'boom' } });
    renderAt('/blog', <BlogPage />, '/blog');
    expect(await screen.findByText('Failed to load articles', undefined, { timeout: 8000 })).toBeInTheDocument();
    expect(requested('GET', '/articles?')).toHaveLength(3);
  }, 10000);

  // Intended behaviour change (Phase 2): before the move the hook meant not to
  // retry 4xx, but detected them by the text "(4" in the error message, so a
  // 400 carrying a server message was retried twice. It now reads the status code.
  it('does not retry a client error', async () => {
    routes['GET /articles'] = () => ({ status: 400, body: { message: 'bad' } });
    renderAt('/blog', <BlogPage />, '/blog');
    expect(await screen.findByText('Failed to load articles')).toBeInTheDocument();
    expect(requested('GET', '/articles?')).toHaveLength(1);
  });

  it('shows the empty state when nothing matches', async () => {
    routes['GET /articles'] = () => ({ body: { articles: [], pagination: { page: 1, limit: 12, total: 0, totalPages: 0 } } });
    renderAt('/blog', <BlogPage />, '/blog');
    expect(await screen.findByText('No articles found')).toBeInTheDocument();
  });
});

describe('article page', () => {
  it('renders the article with sanitised content and counts one view per session', async () => {
    const { container, unmount } = renderAt('/blog/first', <BlogPage />, '/blog');
    expect(await screen.findByRole('heading', { level: 1, name: 'Title first' })).toBeInTheDocument();
    expect(await screen.findByText('Safe text')).toBeInTheDocument();
    expect(container.querySelector('script')).toBeNull();
    expect(container.querySelector('[onerror]')).toBeNull();
    await waitFor(() => expect(requested('POST', '/articles/first/view')).toHaveLength(1));
    unmount();

    renderAt('/blog/first', <BlogPage />, '/blog');
    await screen.findByRole('heading', { level: 1, name: 'Title first' });
    expect(requested('POST', '/articles/first/view')).toHaveLength(1);
  });

  it('shows "Article not found" for an unknown slug', async () => {
    renderAt('/blog/missing', <BlogPage />, '/blog');
    expect(await screen.findByText('Article not found')).toBeInTheDocument();
    expect(requested('GET', '/articles/missing')).toHaveLength(1);
  });
});

describe('admin article manager', () => {
  beforeEach(() => {
    tokenService.setAccessToken('admin-token');
    vi.spyOn(window, 'confirm').mockReturnValue(true);
  });

  it('lists articles with the admin token', async () => {
    renderAt('/admin', <ArticleManager />, '/admin');
    expect(await screen.findByText('Draft one')).toBeInTheDocument();
    expect(screen.getByText('Live one')).toBeInTheDocument();
    const list = requested('GET', '/admin/articles?');
    expect(list[0].url).toContain('/admin/articles?page=1&limit=20');
    expect(list[0].headers.Authorization).toBe('Bearer admin-token');
  });

  it('filters by status', async () => {
    renderAt('/admin', <ArticleManager />, '/admin');
    await screen.findByText('Draft one');
    fireEvent.click(screen.getByRole('button', { name: /^published$/i }));
    await waitFor(() => expect(requested('GET', '/admin/articles?').some(c => c.url.includes('status=published'))).toBe(true));
  });

  it('toggles publish state and deletes, then reloads the list', async () => {
    renderAt('/admin', <ArticleManager />, '/admin');
    const draftRow = (await screen.findByText('Draft one')).closest('tr, li, div[class*="border"]') as HTMLElement;
    const loadsBefore = requested('GET', '/admin/articles?').length;
    await act(async () => {
      fireEvent.click(within(draftRow).getByRole('button', { name: /publish/i }));
    });
    await waitFor(() => expect(requested('PATCH', '/admin/articles/a1/publish')).toHaveLength(1));
    expect(requested('PATCH', '/admin/articles/a1/publish')[0].headers.Authorization).toBe('Bearer admin-token');
    await waitFor(() => expect(requested('GET', '/admin/articles?').length).toBeGreaterThan(loadsBefore));

    const liveRow = screen.getByText('Live one').closest('tr, li, div[class*="border"]') as HTMLElement;
    const loadsBeforeDelete = requested('GET', '/admin/articles?').length;
    await act(async () => {
      fireEvent.click(within(liveRow).getByRole('button', { name: /delete/i }));
    });
    await waitFor(() => expect(requested('DELETE', '/admin/articles/a2')).toHaveLength(1));
    expect(window.confirm).toHaveBeenCalledWith('Delete "Live one"? This cannot be undone.');
    await waitFor(() => expect(requested('GET', '/admin/articles?').length).toBeGreaterThan(loadsBeforeDelete));
  });
});
