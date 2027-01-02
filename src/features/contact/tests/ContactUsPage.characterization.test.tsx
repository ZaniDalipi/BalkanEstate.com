/**
 * Characterization tests for the contact page, written before the P3-B4 move and
 * kept unchanged after it: the page text and links, the advertising and report
 * prefills, the request the form sends and the ad-image upload. The network is
 * stubbed at `fetch`, so the tests do not depend on which client sends it.
 * The test i18n setup renders translation keys, so texts are matched by key.
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import ContactUsPage from '@/src/features/contact/ContactUsPage.page';

const nav = vi.hoisted(() => ({ navigate: vi.fn() }));
vi.mock('@/src/app/router/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/src/app/router/navigation')>()),
  navigate: nav.navigate,
}));
vi.mock('@/src/app/providers/AppContext', () => ({
  useAppContext: () => ({ state: { currentUser: null }, dispatch: vi.fn() }),
}));

type Call = { url: string; init?: RequestInit };
let calls: Call[] = [];
const json = (body: unknown) => new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' } });

beforeEach(() => {
  calls = [];
  vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    calls.push({ url, init });
    if (url.endsWith('/inquiries/contact')) return json({ message: 'ok', inquiryId: 'inq-1' });
    if (url.endsWith('/inquiries/advertising-image')) return json({ url: 'https://cdn.test/ad.webp' });
    return json({});
  }));
});
afterEach(() => {
  vi.unstubAllGlobals();
  window.history.replaceState(null, '', '/');
});

// The footer shows this year, so the year is masked: the snapshot must not break on 1 January.
const textOf = (el: HTMLElement) => (el.textContent ?? '').replace(/\s+/g, ' ').trim().replace(/© \d{4}/, '© YEAR');
const renderPage = (search = '') => {
  window.history.replaceState(null, '', `/en/contact${search}`);
  return render(<HelmetProvider><MemoryRouter><ContactUsPage /></MemoryRouter></HelmetProvider>);
};
const field = (id: string) => document.getElementById(id) as HTMLInputElement;
const type = (id: string, value: string) => fireEvent.change(field(id), { target: { value, name: field(id).name } });
const sent = (suffix: string) => calls.filter(c => c.url.endsWith(suffix));

describe('contact page', () => {
  it('shows the same text and links', () => {
    const { container } = renderPage();
    expect(textOf(container)).toMatchSnapshot();
    expect([...container.querySelectorAll('a')].map(a => a.getAttribute('href'))).toMatchSnapshot('links');
  });

  it('goes home from the back button and to help pages from quick help', () => {
    nav.navigate.mockClear();
    renderPage();
    fireEvent.click(screen.getAllByRole('button')[0]);
    fireEvent.click(screen.getByText('contact:quickHelp.howItWorks'));
    fireEvent.click(screen.getByText('contact:quickHelp.privacy'));
    expect(nav.navigate.mock.calls).toMatchSnapshot();
  });

  it('prefills an advertising request', () => {
    renderPage('?topic=advertise');
    expect(field('contact-subject').value).toBe('advertising');
    expect(field('ad-page').value).toBe('all');
    expect(field('ad-placement').value).toBe('in-content');
    expect(field('contact-message').value).toBe('contact:advertising.prefill');
  });

  it('prefills a listing report', () => {
    renderPage('?topic=report&listing=https%3A%2F%2Fx.test%2Fp%2F1');
    expect(field('contact-subject').value).toBe('support');
    expect(field('contact-message').value).toBe('contact:report.prefill\ncontact:report.listing: https://x.test/p/1\ncontact:report.reason: ');
  });

  it('sends the inquiry and shows the success view', async () => {
    const { container } = renderPage();
    type('contact-name', 'Ana Test');
    type('contact-email', 'ana@example.com');
    type('contact-subject', 'buying');
    type('contact-message', 'I would like to know more about apartments in Tirana.');
    fireEvent.submit(container.querySelector('form') as HTMLFormElement);

    await waitFor(() => expect(sent('/inquiries/contact')).toHaveLength(1));
    const [req] = sent('/inquiries/contact');
    expect(req.init?.method).toBe('POST');
    expect(JSON.parse(String(req.init?.body))).toEqual({
      name: 'Ana Test',
      email: 'ana@example.com',
      subject: 'buying',
      message: 'I would like to know more about apartments in Tirana.',
    });
    await waitFor(() => expect(screen.queryByRole('textbox', { name: /name/i })).toBeNull());
  });

  it('uploads an ad image and sends it with an advertising request', async () => {
    const { container } = renderPage('?topic=advertise');
    type('contact-name', 'Ana Test');
    type('contact-email', 'ana@example.com');
    const file = new File(['img'], 'ad.png', { type: 'image/png' });
    fireEvent.change(container.querySelector('input[type="file"]') as HTMLInputElement, { target: { files: [file] } });

    await waitFor(() => expect(sent('/inquiries/advertising-image')).toHaveLength(1));
    const [upload] = sent('/inquiries/advertising-image');
    expect(upload.init?.method).toBe('POST');
    expect(upload.init?.credentials).toBe('include');
    expect((upload.init?.body as FormData).get('image')).toBe(file);

    await waitFor(() => expect(container.querySelector('img[src="https://cdn.test/ad.webp"]')).not.toBeNull());
    fireEvent.submit(container.querySelector('form') as HTMLFormElement);
    await waitFor(() => expect(sent('/inquiries/contact')).toHaveLength(1));
    expect(JSON.parse(String(sent('/inquiries/contact')[0].init?.body))).toMatchObject({
      subject: 'advertising', adPage: 'all', adPlacement: 'in-content', attachmentUrl: 'https://cdn.test/ad.webp',
    });
  });
});
