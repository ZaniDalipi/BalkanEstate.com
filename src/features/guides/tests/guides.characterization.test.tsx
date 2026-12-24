/**
 * Characterization tests for the buying guides page, written before the P3-B3
 * move and kept unchanged after it: the guide list and one country guide.
 */
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import BuyingGuidesPage from '@/src/features/guides/BuyingGuidesPage.page';
import { COUNTRY_GUIDES } from '@/src/features/guides';

vi.mock('@/src/shared/components/layout/Footer', () => ({ default: () => null }));

const textOf = (el: HTMLElement) => (el.textContent ?? '').replace(/\s+/g, ' ').trim();
const renderAt = (path: string) => render(
  <HelmetProvider>
    <QueryClientProvider client={new QueryClient()}>
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/guides" element={<BuyingGuidesPage />} />
        <Route path="/guides/:country" element={<BuyingGuidesPage />} />
      </Routes>
    </MemoryRouter>
    </QueryClientProvider>
  </HelmetProvider>,
);

describe('buying guides', () => {
  it('lists a card per country guide', () => {
    const { container } = renderAt('/guides');
    expect(textOf(container)).toMatchSnapshot();
  });

  it('shows one country guide', () => {
    const slug = (COUNTRY_GUIDES as Array<{ slug?: string; id?: string }>)[0];
    const key = slug.slug ?? slug.id ?? '';
    const { container } = renderAt(`/guides/${key}`);
    expect(textOf(container)).toMatchSnapshot();
  });
});
