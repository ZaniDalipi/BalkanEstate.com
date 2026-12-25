/**
 * Characterization of the listing's contact column before its split: the
 * markup for a visitor on a sale listing by an agent of an agency, a private
 * rental that is rented for a while yet, and a sold listing (snapshots); the
 * share button (the system sheet, and the menu when it is missing or
 * cancelled), copy link, the agent link, the inquiry and viewing dialogs,
 * the Viber deep link with its fallback, the rented notice that ends the
 * day after, and the calculators per listing type. The shared test i18n
 * renders translation keys.
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import type { Property } from '@/src/shared/types/models';

const m = vi.hoisted(() => ({
  app: { state: { currentUser: null as null | { name: string; email: string; phone: string } } },
  agency: null as null | Record<string, unknown>,
  navigate: vi.fn(),
  openHouse: vi.fn(),
}));
vi.mock('@/src/app/providers/AppContext', () => ({ useAppContext: () => m.app }));
vi.mock('@/src/app/router/navigation', () => ({ navigate: m.navigate }));
vi.mock('@/src/features/agencies', () => ({ useAgency: (id?: string) => ({ agency: id ? m.agency : null }) }));
vi.mock('@/src/features/financing', () => ({ ListingFinancing: () => <div data-testid="financing" /> }));
vi.mock('@/src/features/calculators', () => ({ RentVsBuyCalculator: ({ propertyPrice, country }: { propertyPrice: number; country: string }) => <div data-testid="rent-vs-buy">{propertyPrice} {country}</div> }));
vi.mock('@/src/features/inquiries', () => ({
  PropertyInquiryModal: ({ isOpen, onClose, defaultName }: { isOpen: boolean; onClose: () => void; defaultName: string }) =>
    isOpen ? <div data-testid="inquiry">{defaultName}<button type="button" onClick={onClose}>close-inquiry</button></div> : null,
}));
vi.mock('@/src/features/rental', () => ({
  RentAffordabilityCalculator: () => <div data-testid="affordability" />,
  MoveInCostBreakdown: () => <div data-testid="move-in" />,
  ScheduleViewingModal: ({ isOpen }: { isOpen: boolean }) => (isOpen ? <div data-testid="viewing" /> : null),
}));
vi.mock('@/src/features/open-houses', () => ({
  OpenHouseSection: (props: { viewer: unknown; onRequestViewing?: () => void; onAskSeller: () => void }) => {
    m.openHouse(props);
    return <div data-testid="open-house"><button type="button" onClick={props.onAskSeller}>ask-seller</button></div>;
  },
}));
vi.mock('@/shared/components/property/SellerAvatar', () => ({ default: () => <span data-testid="avatar" /> }));

import { PropertyContact } from '@/src/features/property-details/presentation/components/listing/PropertyContact';

const DAY = 86_400_000;
const listing = (overrides: Partial<Property>): Property => ({
  id: 'p1', sellerId: 's1', status: 'active', title: 'Sea view flat', price: 180000, address: 'Rruga 1',
  city: 'Durrës', country: 'Albania', sqft: 95, yearBuilt: 2018, description: '', specialFeatures: [], materials: [],
  amenities: [], images: [], imageUrl: 'https://example.com/a.jpg', lat: 41.3, lng: 19.45,
  seller: { type: 'private', name: 'Ana', phone: '' }, propertyType: 'apartment', listingType: 'sale',
  createdAt: 1, lastRenewed: 1, views: 0, saves: 0, inquiries: 0,
  ...overrides,
} as Property);

const agentListing = listing({
  seller: { type: 'agent', name: 'Besa', phone: '+355 (69) 123-4567', agentId: 'a7', agencyId: 'g1' },
  visitAvailability: { enabled: true, days: [1], startTime: '10:00', endTime: '12:00', slotDurationMinutes: 30 },
} as Partial<Property>);
const agency = { _id: 'g1', slug: 'blue-sea', name: 'Blue Sea', logo: 'https://img.example.test/logo.png', totalAgents: 4, totalProperties: 31, city: 'Durrës', country: 'Albania' };

const renderContact = (property: Property, onContactSeller = vi.fn(), isCreatingConversation = false) =>
  render(<PropertyContact property={property} isCreatingConversation={isCreatingConversation} onContactSeller={onContactSeller} />);

describe('PropertyContact (characterization)', () => {
  beforeEach(() => {
    m.app.state.currentUser = null;
    m.agency = null;
    m.navigate.mockReset();
    m.openHouse.mockReset();
    Object.defineProperty(navigator, 'share', { value: undefined, configurable: true, writable: true });
  });
  afterEach(() => vi.useRealTimers());

  it('an agent of an agency on a sale listing', () => {
    m.agency = agency;
    const { container } = renderContact(agentListing);
    expect(container.innerHTML).toMatchSnapshot();
  });

  it('a private rental, rented for a while yet', () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-03-10T12:00:00'));
    const { container } = renderContact(listing({
      listingType: 'rent', status: 'rented', rentedUntil: new Date('2026-04-02T00:00:00').getTime(),
      seller: { type: 'private', name: 'Ana', phone: '069 111' },
    } as Partial<Property>));
    expect(container.innerHTML).toMatchSnapshot();
  });

  it('a sold listing', () => {
    const { container } = renderContact(listing({ status: 'sold', seller: { type: 'private', name: 'Ana', phone: '069 111' } } as Partial<Property>));
    expect(container.innerHTML).toMatchSnapshot();
    expect(screen.queryByTestId('open-house')).toBeNull();
  });

  it('shares with the system sheet, and falls back to the menu when it is cancelled or missing', async () => {
    const share = vi.fn().mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error('cancel'));
    Object.defineProperty(navigator, 'share', { value: share, configurable: true, writable: true });
    renderContact(agentListing);
    await act(async () => { fireEvent.click(screen.getByText('property:actions.share')); });
    expect(share).toHaveBeenCalledWith({ title: 'Sea view flat', url: window.location.href });
    expect(screen.queryByText('property:actions.copyLink')).toBeNull();
    await act(async () => { fireEvent.click(screen.getByText('property:actions.share')); });
    expect(screen.getByText('property:actions.copyLink')).toBeTruthy();
  });

  it('copies the link and closes the menu; the menu links share the page', () => {
    const writeText = vi.fn();
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    renderContact(agentListing);
    fireEvent.click(screen.getByText('property:actions.share'));
    const href = encodeURIComponent(window.location.href);
    expect(screen.getByText('common:social.facebook').closest('a')?.getAttribute('href')).toBe(`https://www.facebook.com/sharer/sharer.php?u=${href}`);
    expect(screen.getByText('common:social.twitter').closest('a')?.getAttribute('href')).toBe(`https://twitter.com/intent/tweet?url=${href}&text=${encodeURIComponent('Sea view flat')}`);
    expect(screen.getByText('common:social.whatsapp').closest('a')?.getAttribute('href')).toBe(`https://wa.me/?text=${encodeURIComponent('Sea view flat ' + window.location.href)}`);
    fireEvent.click(screen.getByText('property:actions.copyLink'));
    expect(writeText).toHaveBeenCalledWith(window.location.href);
    expect(screen.queryByText('property:actions.copyLink')).toBeNull();
    fireEvent.click(screen.getByText('property:actions.share'));
    fireEvent.click(screen.getByText('property:actions.share'));
    expect(screen.queryByText('property:actions.copyLink')).toBeNull();
  });

  it('links an agent to their profile, by agent id or else the seller id', () => {
    renderContact(agentListing);
    fireEvent.click(screen.getByText('Besa'));
    expect(m.navigate).toHaveBeenLastCalledWith('/agents/a7');
    m.navigate.mockReset();
    renderContact(listing({ seller: { type: 'agent', name: 'Dua', phone: '' } } as Partial<Property>));
    fireEvent.click(screen.getByText('Dua'));
    expect(m.navigate.mock.calls[0][0]).toContain('s1');
  });

  it('opens the inquiry from the Email button, the inquiry button and the open house, with the user prefilled', () => {
    m.app.state.currentUser = { name: 'Vera', email: 'v@example.test', phone: '1' };
    renderContact(agentListing);
    expect(m.openHouse.mock.calls[0][0].viewer).toEqual({ name: 'Vera', email: 'v@example.test', phone: '1', isSignedIn: true });
    expect(typeof m.openHouse.mock.calls[0][0].onRequestViewing).toBe('function');
    fireEvent.click(screen.getByText('property:actions.email'));
    expect(screen.getByTestId('inquiry').textContent).toContain('Vera');
    fireEvent.click(screen.getByText('close-inquiry'));
    fireEvent.click(screen.getByText('property:actions.sendInquiry'));
    expect(screen.getByTestId('inquiry')).toBeTruthy();
    fireEvent.click(screen.getByText('close-inquiry'));
    fireEvent.click(screen.getByText('ask-seller'));
    expect(screen.getByTestId('inquiry')).toBeTruthy();
  });

  it('schedules a visit only when visits are open', () => {
    renderContact(agentListing);
    fireEvent.click(screen.getByText('property:actions.scheduleVisit'));
    expect(screen.getByTestId('viewing')).toBeTruthy();
    renderContact(listing({}));
    const closed = screen.getAllByText('property:actions.scheduleVisit')[1].closest('button')!;
    expect(closed.disabled).toBe(true);
    expect(m.openHouse.mock.calls.at(-1)[0].onRequestViewing).toBeUndefined();
  });

  it('opens Viber, then the Viber site when the page is still showing after 1.5 s', () => {
    vi.useFakeTimers();
    const open = vi.spyOn(window, 'open').mockImplementation(() => null);
    renderContact(agentListing);
    const viber = screen.getByText('property:actions.viberSeller').closest('a')!;
    expect(viber.getAttribute('href')).toBe('viber://chat?number=355691234567');
    const wa = screen.getByText('property:actions.whatsappSeller').closest('a')!;
    expect(wa.getAttribute('href')).toBe(`https://wa.me/+355691234567?text=${encodeURIComponent('property:actions.whatsappMessage')}`);
    fireEvent.click(viber);
    vi.advanceTimersByTime(1499);
    expect(open).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(open).toHaveBeenCalledWith('https://www.viber.com/', '_blank');
    open.mockRestore();
  });

  it('shows the rented notice through its last day, not after', () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    const until = new Date('2026-04-02T00:00:00').getTime();
    const rented = listing({ listingType: 'rent', status: 'rented', rentedUntil: until } as Partial<Property>);
    vi.setSystemTime(new Date('2026-04-02T23:00:00'));
    const first = renderContact(rented);
    expect(screen.queryByText('rental:status.availableFromNotice')).toBeTruthy();
    first.unmount();
    vi.setSystemTime(new Date(new Date('2026-04-02T00:00:00').getTime() + DAY + 1000));
    renderContact(rented);
    expect(screen.queryByText('rental:status.availableFromNotice')).toBeNull();
  });

  it('labels the message button by state and disables it while starting or sold', () => {
    const onContactSeller = vi.fn();
    const { rerender } = renderContact(listing({}), onContactSeller, true);
    expect(screen.getByText('property:actions.startingChat').closest('button')!.disabled).toBe(true);
    rerender(<PropertyContact property={listing({ status: 'rented' })} isCreatingConversation={false} onContactSeller={onContactSeller} />);
    fireEvent.click(screen.getAllByText('rental:status.inquireAvailability').at(-1)!);
    expect(onContactSeller).toHaveBeenCalledTimes(1);
    rerender(<PropertyContact property={listing({})} isCreatingConversation={false} onContactSeller={onContactSeller} />);
    expect(screen.getByText('property:actions.messageSeller')).toBeTruthy();
  });

  it('visits the agency, and shows the calculators per listing type', () => {
    m.agency = agency;
    renderContact(agentListing);
    fireEvent.click(screen.getByText('agents:profilePage.agencyCard.visitAgency'));
    expect(m.navigate).toHaveBeenCalledWith(expect.stringContaining('blue-sea'), { state: { agency } });
    expect(screen.getByTestId('financing')).toBeTruthy();
    expect(screen.getByTestId('rent-vs-buy').textContent).toBe('180000 Albania');
    expect(screen.queryByTestId('affordability')).toBeNull();
    renderContact(listing({ listingType: 'rent' }));
    expect(screen.getByTestId('affordability')).toBeTruthy();
    expect(screen.getByTestId('move-in')).toBeTruthy();
  });
});
