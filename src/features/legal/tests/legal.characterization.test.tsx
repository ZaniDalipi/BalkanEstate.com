/**
 * Characterization tests for the legal pages, written before the P3-B3 move and
 * kept unchanged after it: each page's text, footer links and the back button.
 */
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import AboutPage from '@/src/features/legal/AboutPage.page';
import CookiePolicyPage from '@/src/features/legal/CookiePolicyPage.page';
import PrivacyPolicyPage from '@/src/features/legal/PrivacyPolicyPage.page';
import RefundPolicyPage from '@/src/features/legal/RefundPolicyPage.page';
import TermsOfServicePage from '@/src/features/legal/TermsOfServicePage.page';
import { LegalFooter } from '@/src/features/legal';

const nav = vi.hoisted(() => ({ navigate: vi.fn() }));
vi.mock('@/src/app/router/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/src/app/router/navigation')>()),
  navigate: nav.navigate,
}));
vi.mock('@/src/shared/components/layout/Footer', () => ({ default: () => null }));

// The footer shows this year, so the year is masked: the snapshot must not break on 1 January.
const textOf = (el: HTMLElement) => (el.textContent ?? '').replace(/\s+/g, ' ').trim().replace(/© \d{4}/, '© YEAR');
const renderPage = (Page: React.ComponentType) => render(
  <HelmetProvider><MemoryRouter><Page /></MemoryRouter></HelmetProvider>,
);

describe.each([
  ['privacy', PrivacyPolicyPage], ['terms', TermsOfServicePage], ['cookies', CookiePolicyPage], ['refund', RefundPolicyPage],
])('%s policy page', (_name, Page) => {
  it('shows the same text and links', () => {
    const { container } = renderPage(Page);
    expect(textOf(container)).toMatchSnapshot();
    expect([...container.querySelectorAll('a')].map(a => a.getAttribute('href'))).toMatchSnapshot('links');
  });

  it('goes back home from the back button', () => {
    nav.navigate.mockClear();
    renderPage(Page);
    fireEvent.click(screen.getAllByRole('button')[0]);
    expect(nav.navigate).toHaveBeenCalledWith('/', { direction: 'back' });
  });
});

describe('about page', () => {
  it('shows the same text', () => {
    const { container } = renderPage(AboutPage);
    expect(textOf(container)).toMatchSnapshot();
  });
});

describe('legal footer', () => {
  it('links to the legal pages', () => {
    const { container } = render(<MemoryRouter><LegalFooter /></MemoryRouter>);
    expect([...container.querySelectorAll('a')].map(a => a.getAttribute('href'))).toMatchSnapshot();
  });
});
