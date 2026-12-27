/** An agency's or agent's listings as a visitor uses them: the link holds the search, the tab and the page. */
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { NuqsAdapter } from 'nuqs/adapters/react-router/v7';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Property } from '@/types';

vi.mock('react-i18next', async (original) => {
  // The English text, filled in.
  const t = (_key: string, options: string | Record<string, unknown>) =>
    typeof options === 'string' ? options : String(options.defaultValue).replace(/{{(\w+)}}/g, (_, name: string) => String(options[name]));
  return { ...(await original<object>()), useTranslation: () => ({ t, i18n: { language: 'en' } }) };
});
vi.mock('@/src/features/property-details/components/PropertyCard', () => ({ default: ({ property }: { property: Property }) => <article>{property.title}</article> }));

const { ListingPortfolio } = await import('..');

const home = (n: number, over: Partial<Property> = {}): Property => ({
  id: `p${n}`, title: `Home ${n}`, status: 'active', listingType: 'sale', propertyType: 'apartment', city: n <= 5 ? 'Durrës' : 'Tirana', country: 'Albania', price: n * 10_000,
  specialFeatures: [], materials: [], amenities: [], ...over,
} as Property);

const LISTINGS = [
  ...Array.from({ length: 30 }, (_, i) => home(i + 1)),
  home(31, { title: 'Rental', listingType: 'rent', price: 400 }),
  home(32, { title: 'Sold villa', status: 'sold', propertyType: 'villa', hasPool: true }),
];

type Props = React.ComponentProps<typeof ListingPortfolio>;
const open = (query = '', props: Partial<Props> = {}) => {
  window.history.replaceState(null, '', `/agencies/x${query}`);
  const element = <NuqsAdapter><ListingPortfolio listings={LISTINGS} columns="three" loading={false} {...props} /></NuqsAdapter>;
  render(<RouterProvider router={createBrowserRouter([{ path: '/agencies/x', element }])} />);
};
const link = () => Object.fromEntries(new URLSearchParams(window.location.search));
const cards = () => screen.queryAllByRole('article').map((card) => card.textContent);
const settled = () => waitFor(() => expect(screen.queryByTestId('portfolio-skeleton')).not.toBeInTheDocument());

beforeEach(() => {
  Element.prototype.scrollIntoView = vi.fn();
});

describe('listing portfolio', () => {
  it('shows a page at a time and turns to the next, from its top', async () => {
    open();
    expect(cards()).toHaveLength(12);
    expect(screen.getByRole('status')).toHaveTextContent('Showing 1–12 of 31');
    expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(await screen.findByTestId('portfolio-skeleton')).toBeInTheDocument();
    expect(Element.prototype.scrollIntoView).toHaveBeenCalled();
    await settled();
    expect(cards()[0]).toBe('Home 13');
    expect(link()).toEqual({ page: '2' });
    fireEvent.click(screen.getByRole('button', { name: 'Page 3' }));
    await waitFor(() => expect(cards()).toEqual(['Home 25', 'Home 26', 'Home 27', 'Home 28', 'Home 29', 'Home 30', 'Rental']));
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();
  });

  it('jumps to any page from the list phones get', async () => {
    open();
    fireEvent.change(screen.getByRole('combobox', { name: 'Listing pages' }), { target: { value: '3' } });
    await waitFor(() => expect(cards()).toContain('Home 25'));
    expect(within(screen.getByRole('combobox', { name: 'Listing pages' })).getAllByRole('option').map((option) => option.textContent)).toEqual(['Page 1 of 3', 'Page 2 of 3', 'Page 3 of 3']);
  });

  it('searches every listing, not only the page on screen, and starts at the first page', async () => {
    open('?page=3');
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'durres under 40k' } });
    await waitFor(() => expect(link()).toEqual({ q: 'durres under 40k' }));
    await waitFor(() => expect(cards()).toEqual(['Home 1', 'Home 2', 'Home 3', 'Home 4']));
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Clear search' }));
    await waitFor(() => expect(cards()).toHaveLength(12));
    expect(link()).toEqual({});
  });

  it('opens the tab that has the match, and leads there from one that has none', async () => {
    open('?q=pool');
    expect(cards()).toEqual(['Sold villa']);
    expect(screen.getByRole('button', { name: /^Sold/ })).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(screen.getByRole('button', { name: /^Active listings/ }));
    await screen.findByText('No properties match your search');
    fireEvent.click(screen.getAllByRole('button', { name: 'Sold (1)' }).at(-1)!);
    await waitFor(() => expect(cards()).toEqual(['Sold villa']));
  });

  it('narrows to rentals, with counts that follow the search', async () => {
    open('?q=tirana');
    fireEvent.click(screen.getByRole('button', { name: 'For Rent (1)' }));
    await waitFor(() => expect(cards()).toEqual(['Rental']));
    expect(link()).toEqual({ q: 'tirana', type: 'rent' });
    expect(screen.getByRole('button', { name: 'For Sale (25)' })).toBeInTheDocument();
  });

  it('filters by what a listing is, and says how many filters are set', async () => {
    open('?page=2');
    fireEvent.click(screen.getByRole('button', { name: 'Filters' }));
    fireEvent.change(screen.getByRole('combobox', { name: 'City' }), { target: { value: 'Durrës' } });
    fireEvent.change(screen.getByRole('textbox', { name: 'Price Range: Max' }), { target: { value: '30.000 €' } });
    await waitFor(() => expect(link()).toEqual({ city: 'Durrës', maxPrice: '30000' }));
    await waitFor(() => expect(cards()).toEqual(['Home 1', 'Home 2', 'Home 3']));
    expect(screen.getByRole('button', { name: 'Filters (2)' })).toHaveAttribute('aria-expanded', 'true');
    fireEvent.click(screen.getByRole('button', { name: 'Reset Filters' }));
    await waitFor(() => expect(cards()).toHaveLength(12));
    expect(link()).toEqual({});
  });

  it('explains a price range that is the wrong way round, and keeps the listings', async () => {
    open('?minPrice=100000');
    fireEvent.click(screen.getByRole('button', { name: /Filters/ }));
    const max = screen.getByRole('textbox', { name: 'Price Range: Max' });
    fireEvent.change(max, { target: { value: '5000' } });
    expect(await screen.findByRole('alert')).toHaveTextContent('The maximum is lower than the minimum.');
    expect(link()).toEqual({ minPrice: '100000' });
    fireEvent.change(max, { target: { value: '120000' } });
    await waitFor(() => expect(cards()).toEqual(['Home 10', 'Home 11', 'Home 12']));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('leads out of filters that leave nothing', async () => {
    open('?kind=parking&beds=9');
    fireEvent.click(screen.getByRole('button', { name: 'Reset Filters' }));
    await waitFor(() => expect(cards()).toHaveLength(12));
  });

  it('sorts all pages, not only the one on screen', async () => {
    open('?page=2');
    fireEvent.change(screen.getByRole('combobox', { name: 'Sort by' }), { target: { value: 'price-desc' } });
    await waitFor(() => expect(cards().slice(0, 2)).toEqual(['Home 30', 'Home 29']));
    expect(link()).toEqual({ sort: 'price-desc' });
  });

  it('says when nothing matches and leads back', async () => {
    open('?q=zzzzzz');
    expect(screen.getByText('No properties match your search')).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole('button', { name: 'Clear search' }).at(-1)!);
    await waitFor(() => expect(cards()).toHaveLength(12));
  });

  it('ignores what a hand-edited link cannot mean', () => {
    open('?page=999&status=secret&type=free');
    expect(cards().at(-1)).toBe('Rental');
    expect(screen.getByRole('status')).toHaveTextContent('Showing 25–31 of 31');
  });

  it('turns pages without adding steps to history, so Back leaves in one go', async () => {
    open();
    const steps = window.history.length;
    fireEvent.click(screen.getByRole('button', { name: 'Page 2' }));
    await waitFor(() => expect(link()).toEqual({ page: '2' }));
    expect(window.history.length).toBe(steps);
  });

  it('shows placeholders while loading, never zeros', () => {
    open('', { listings: [], loading: true });
    expect(screen.getByTestId('portfolio-skeleton')).toBeInTheDocument();
    expect(screen.queryByText(/\(0\)|No listings/)).not.toBeInTheDocument();
  });

  it('says when there are none, and when they could not be loaded', () => {
    open('', { listings: [] });
    expect(screen.getByText('No listings available')).toBeInTheDocument();
    const onRetry = vi.fn();
    open('', { listings: [], failed: true, onRetry });
    fireEvent.click(within(screen.getByRole('alert')).getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalled();
  });
});
