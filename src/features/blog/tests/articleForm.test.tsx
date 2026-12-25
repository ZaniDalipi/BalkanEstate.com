/**
 * Admin article form: load an article for editing, change it, save it.
 * Checks the requests (method, URL, auth, payload) and the error shown on failure.
 */
import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render as rtlRender, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import ArticleManagerForm from '../presentation/admin/ArticleManagerForm';
import { tokenService } from '@/src/infrastructure/api/tokenService';
import { API_URL } from '@/src/infrastructure/api/config';

// The form loads the article with a query: each render gets its own client.
const render = (ui: React.ReactElement) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return rtlRender(ui, { wrapper: ({ children }) => <QueryClientProvider client={client}>{children}</QueryClientProvider> });
};

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, a?: unknown) => (typeof a === 'string' ? a : key),
    i18n: { language: 'en', changeLanguage: vi.fn() },
  }),
  Trans: ({ children }: { children: React.ReactNode }) => children,
  initReactI18next: { type: '3rdParty', init: vi.fn() },
}));

type Call = { url: string; method: string; headers: Record<string, string>; body?: unknown };
let calls: Call[] = [];
let saveStatus = 200;

const body = 'This is the body of the article, long enough to pass the fifty character check.';
const article = {
  _id: 'a1', title: 'Old title', slug: 'old-title', excerpt: 'An excerpt of the article', content: `<p>${body}</p>`,
  category: 'market', tags: ['tirana'], country: 'Albania', countryCode: 'AL', coverImageFit: 'cover',
  status: 'draft', isFeatured: false,
};

const json = (status: number, payload: unknown) =>
  new Response(JSON.stringify(payload), { status, headers: { 'content-type': 'application/json' } });

beforeEach(() => {
  calls = [];
  saveStatus = 200;
  tokenService.setAccessToken('admin-token');
  vi.mocked(global.fetch).mockImplementation(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const method = (init?.method || 'GET').toUpperCase();
    calls.push({
      url, method,
      headers: (init?.headers as Record<string, string>) || {},
      body: typeof init?.body === 'string' ? JSON.parse(init.body) : undefined,
    });
    const path = url.replace(API_URL, '');
    if (method === 'GET' && path === '/admin/articles/a1') return json(200, { article });
    if (method === 'PATCH' && path === '/admin/articles/a1') {
      return saveStatus === 200 ? json(200, { article }) : json(saveStatus, { message: 'Title is too long' });
    }
    return json(200, {});
  });
});

describe('admin article form', () => {
  it('loads the article with the admin token and saves the changes as a PATCH', async () => {
    const onClose = vi.fn();
    render(<ArticleManagerForm articleId="a1" onClose={onClose} />);

    const title = await screen.findByDisplayValue('Old title');
    const load = calls.find(c => c.method === 'GET' && c.url.endsWith('/admin/articles/a1'))!;
    expect(load.headers.Authorization).toBe('Bearer admin-token');
    await screen.findByText(body);

    fireEvent.change(title, { target: { value: '  New title  ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save Draft' }));

    await waitFor(() => expect(calls.some(c => c.method === 'PATCH')).toBe(true));
    const save = calls.find(c => c.method === 'PATCH')!;
    expect(save.url).toBe(`${API_URL}/admin/articles/a1`);
    expect(save.headers.Authorization).toBe('Bearer admin-token');
    expect(save.body).toMatchObject({
      title: 'New title', excerpt: 'An excerpt of the article', category: 'market', tags: ['tirana'],
      country: 'Albania', countryCode: 'AL', coverImageFit: 'cover', status: 'draft', isFeatured: false,
    });
    expect(String((save.body as { content: string }).content)).toContain(body);
    await waitFor(() => expect(onClose).toHaveBeenCalled(), { timeout: 2000 });
  });

  it("shows the server's message when saving fails", async () => {
    saveStatus = 400;
    render(<ArticleManagerForm articleId="a1" onClose={vi.fn()} />);
    await screen.findByDisplayValue('Old title');
    await screen.findByText(body);
    fireEvent.click(screen.getByRole('button', { name: 'Save Draft' }));
    expect(await screen.findByText('Title is too long')).toBeInTheDocument();
  });

  it('blocks saving with the field errors when required text is too short', async () => {
    render(<ArticleManagerForm articleId="a1" onClose={vi.fn()} />);
    const excerpt = await screen.findByDisplayValue('An excerpt of the article');
    fireEvent.change(excerpt, { target: { value: 'short' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save Draft' }));
    expect(await screen.findByText('Please fix the highlighted fields before saving.')).toBeInTheDocument();
    expect(calls.some(c => c.method === 'PATCH')).toBe(false);
  });
});
