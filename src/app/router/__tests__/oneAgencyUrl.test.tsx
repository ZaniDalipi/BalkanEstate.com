import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AgencyRoute } from '../AgencyRoute';
import { navigate, registerRouter } from '../navigation';
import { agencyAddressToMoveTo } from '../useOneAgencyUrl';

vi.mock('@/src/app/navigation/routePreload', () => ({
  routeImporters: { agencyDetail: async () => ({ default: ({ agency }: { agency: { name: string } }) => <h1>{agency.name}</h1> }) },
}));
vi.mock('@/src/app/components/QueryErrorBoundary', () => ({ QueryErrorBoundary: ({ children }: { children: React.ReactNode }) => <>{children}</> }));

const ID = '69b2ae4e2ae77dad7fa455c1';
const SLUG = 'north-macedonia/balkan-estate-ai';
const NAMED = `/en/agencies/${SLUG}`;
const agency = { _id: ID, name: 'Balkan Estate AI', slug: SLUG };
const fetchMock = vi.fn();

const open = (entry: string | { pathname: string; state: unknown }) => {
  const router = createMemoryRouter([{ path: '/en/agencies/*', element: <AgencyRoute /> }, { path: '/en/account', element: <p>Account</p> }], { initialEntries: ['/en/account', entry] });
  registerRouter(router);
  const client = new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, retryDelay: 1, placeholderData: (previous: unknown) => previous } } });
  render(<QueryClientProvider client={client}><RouterProvider router={router} /></QueryClientProvider>);
  return router;
};

describe('one URL per agency', () => {
  beforeEach(() => {
    fetchMock.mockReset().mockImplementation(async () => ({ status: 200, ok: true, headers: new Headers({ 'content-type': 'application/json' }), json: async () => ({ agency, properties: [] }) }));
    vi.stubGlobal('fetch', fetchMock);
  });
  afterEach(() => vi.unstubAllGlobals());

  it('moves a link with the id to the one with the name, loading once and keeping the query', async () => {
    const router = open(`/en/agencies/${ID}?from=mail#team`);
    expect(await screen.findByText('Balkan Estate AI')).toBeInTheDocument();
    expect(router.state.location).toMatchObject({ pathname: NAMED, search: '?from=mail', hash: '#team' });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('leaves no id URL behind for Back to stop at', async () => {
    const router = open(`/en/agencies/${ID}`);
    await screen.findByText('Balkan Estate AI');
    await router.navigate(-1);
    expect(await screen.findByText('Account')).toBeInTheDocument();
  });

  it('moves an old comma link and one in capitals', async () => {
    const router = open('/en/agencies/north-macedonia,balkan-estate-ai');
    await waitFor(() => expect(router.state.location.pathname).toBe(NAMED));
    await router.navigate('/en/agencies/North-Macedonia/Balkan-Estate-AI');
    await waitFor(() => expect(router.state.location.pathname).toBe(NAMED));
  });

  it('keeps the agency a card passed along', async () => {
    const router = open({ pathname: `/en/agencies/${ID}`, state: { agency } });
    expect(await screen.findByText('Balkan Estate AI')).toBeInTheDocument();
    expect(router.state.location.pathname).toBe(NAMED);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('opens another agency from this one without being sent back', async () => {
    const router = open(NAMED);
    await screen.findByText('Balkan Estate AI');
    fetchMock.mockImplementation(async () => ({ status: 200, ok: true, headers: new Headers({ 'content-type': 'application/json' }), json: async () => ({ agency: { _id: 'b', name: 'Other', slug: 'albania/other' } }) }));
    navigate('/en/agencies/albania/other');
    expect(await screen.findByText('Other')).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/en/agencies/albania/other');
  });

  it('stays on the id when the agency has no whole slug', () => {
    expect(agencyAddressToMoveTo(ID, { slug: undefined })).toBeNull();
    expect(agencyAddressToMoveTo(ID, { slug: 'north-macedonia/' })).toBeNull();
    expect(agencyAddressToMoveTo(ID, undefined)).toBeNull();
    expect(agencyAddressToMoveTo(SLUG, { slug: SLUG })).toBeNull();
  });
});
