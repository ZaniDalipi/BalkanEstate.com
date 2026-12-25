/**
 * Characterization of the agents directory card before its split: the
 * markup of an agency agent with a photo and of an independent agent
 * without one (snapshots); the reveal on scroll and the score bar filling
 * after it; the photo falling back to the default avatar; the signed-in
 * agent seeing their own new photo; opening the profile from the card and
 * its button; and opening the agency (by id or by its name's slug) without
 * opening the profile. The shared test i18n renders translation keys.
 */
import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import type { Agent } from '@/src/shared/types/models';

const m = vi.hoisted(() => ({
  app: { state: { currentUser: null as null | { id: string; avatarUrl?: string } } },
  navigate: vi.fn(), getPublicAgency: vi.fn(),
  observers: [] as { cb: IntersectionObserverCallback; unobserve: ReturnType<typeof vi.fn>; disconnect: ReturnType<typeof vi.fn> }[],
}));
vi.mock('@/src/app/providers/AppContext', () => ({ useAppContext: () => m.app }));
vi.mock('@/src/app/router/navigation', () => ({ navigate: m.navigate }));
vi.mock('@/src/features/agencies', () => ({ getPublicAgency: m.getPublicAgency }));
vi.mock('@/src/shared/components/avatar/DefaultAvatar', () => ({ default: ({ seed }: { seed: string }) => <span data-testid="default-avatar">{seed}</span> }));

import AgentCard from '@/src/features/agents/presentation/components/AgentCard';

class FakeObserver {
  unobserve = vi.fn();
  disconnect = vi.fn();
  observe = vi.fn();
  constructor(cb: IntersectionObserverCallback) { m.observers.push({ cb, unobserve: this.unobserve, disconnect: this.disconnect }); }
}

const agent = (overrides: Partial<Agent>): Agent => ({
  id: 'a1', agentId: 'AGT-1', userId: 'u1', name: 'Besa Hoxha', email: '', phone: '', role: 'agent',
  city: 'Tirana', country: 'Albania', rating: 4.56, propertiesSold: 12, totalSalesValue: 1_200_000, activeListings: 7,
  specializations: ['Luxury', 'Rentals', 'Land'], testimonials: [{}, {}] as Agent['testimonials'],
  licenseVerified: true, agencyName: 'Blue Sea', agencyId: 'g1', agencyLogo: 'https://img.example.test/logo.png',
  avatarUrl: 'https://img.example.test/besa.jpg', ...overrides,
} as Agent);

const independent = agent({
  name: 'Dua', avatarUrl: undefined, agencyName: 'Independent Agent', agencyId: undefined, agencyLogo: undefined,
  totalSalesValue: 0, propertiesSold: 0, activeListings: 0, rating: 0, testimonials: [], specializations: [],
  licenseVerified: false, city: undefined, country: undefined, address: undefined, serviceAreas: ['Durrës'],
});

const reveal = () => act(() => {
  const target = document.createElement('div');
  m.observers.at(-1)!.cb([{ isIntersecting: true, target } as unknown as IntersectionObserverEntry], {} as IntersectionObserver);
});

describe('AgentCard (characterization)', () => {
  beforeEach(() => {
    m.app.state.currentUser = null;
    m.navigate.mockReset();
    m.getPublicAgency.mockReset();
    m.observers = [];
    vi.stubGlobal('IntersectionObserver', FakeObserver);
  });

  it('an agency agent with a photo', () => {
    const { container } = render(<AgentCard agent={agent({})} />);
    expect(container.innerHTML).toMatchSnapshot();
  });

  it('an independent agent without a photo, sales or listings', () => {
    const { container } = render(<AgentCard agent={independent} index={2} />);
    expect(container.innerHTML).toMatchSnapshot();
  });

  it('reveals on scroll, then fills the score bar 300 ms + 100 ms per index later', () => {
    vi.useFakeTimers();
    const { container } = render(<AgentCard agent={agent({})} index={2} />);
    const card = container.firstElementChild as HTMLElement;
    expect(card.className).toContain('opacity-0');
    expect(card.style.transitionDelay).toBe('200ms');
    reveal();
    expect(card.className).toContain('opacity-100');
    expect(m.observers[0].unobserve).toHaveBeenCalled();
    const bar = screen.getByRole('progressbar').firstElementChild as HTMLElement;
    expect(bar.style.width).toBe('0%');
    act(() => { vi.advanceTimersByTime(499); });
    expect(bar.style.width).toBe('0%');
    act(() => { vi.advanceTimersByTime(1); });
    expect(bar.style.width).not.toBe('0%');
    fireEvent.mouseEnter(card);
    expect(bar.style.boxShadow).toBe('0 0 8px rgba(59, 130, 246, 0.4)');
    fireEvent.mouseLeave(card);
    expect(bar.style.boxShadow).toBe('none');
    vi.useRealTimers();
  });

  it('falls back to the default avatar when the photo fails, and shows the signed-in agent their own photo', () => {
    const { unmount } = render(<AgentCard agent={agent({})} />);
    const img = screen.getByAltText('Besa Hoxha - Real Estate Agent in Tirana, Albania');
    fireEvent.load(img);
    expect(img.className).toContain('opacity-100');
    fireEvent.error(img);
    expect(screen.getByTestId('default-avatar').textContent).toBe('u1');
    unmount();
    m.app.state.currentUser = { id: 'u1', avatarUrl: 'https://img.example.test/new.jpg' };
    render(<AgentCard agent={agent({})} />);
    expect(screen.getByAltText(/Besa Hoxha/).getAttribute('src')).toContain('new');
  });

  it('opens the profile from the card and from its button', () => {
    render(<AgentCard agent={agent({})} />);
    fireEvent.click(screen.getByText('Besa Hoxha'));
    fireEvent.click(screen.getByText('agents:card.viewProfile'));
    expect(m.navigate).toHaveBeenCalledTimes(3);
    expect(m.navigate.mock.calls[0]).toEqual([expect.stringContaining('AGT-1'), { direction: 'up' }]);
    render(<AgentCard agent={agent({ agentId: undefined })} />);
    fireEvent.click(screen.getAllByText('Besa Hoxha')[1]);
    expect(m.navigate.mock.calls.at(-1)![0]).toContain('a1');
  });

  it('opens the agency by id, or by its name, without opening the profile; a failed lookup stays', async () => {
    const found = { _id: 'g1', slug: 'blue-sea', name: 'Blue Sea' };
    m.getPublicAgency.mockResolvedValue(found);
    render(<AgentCard agent={agent({})} />);
    await act(async () => { fireEvent.click(screen.getByText('agents:card.agencyRates')); });
    expect(m.getPublicAgency).toHaveBeenCalledWith('g1');
    expect(m.navigate).toHaveBeenCalledTimes(1);
    expect(m.navigate).toHaveBeenCalledWith(expect.stringContaining('blue-sea'), { state: { agency: found }, direction: 'up' });
    m.getPublicAgency.mockRejectedValueOnce(new Error('x'));
    render(<AgentCard agent={agent({ agencyId: undefined, agencyName: 'Sun & Sea Homes' })} />);
    await act(async () => { fireEvent.click(screen.getAllByText('agents:card.agencyRates')[1]); });
    expect(m.getPublicAgency).toHaveBeenLastCalledWith('sun-sea-homes');
    expect(m.navigate).toHaveBeenCalledTimes(1);
  });

  it('shows the price range from sales, the hot label past 5 listings, and the score for an independent agent', () => {
    render(<AgentCard agent={agent({})} />);
    expect(screen.getByText('agents:card.hot')).toBeTruthy();
    expect(screen.getByText('+3%')).toBeTruthy();
    expect(screen.getByText('+1')).toBeTruthy();
    render(<AgentCard agent={independent} />);
    expect(screen.getByText('agents:card.contactForPricing')).toBeTruthy();
    expect(screen.getByText('agents:card.performanceScore')).toBeTruthy();
    expect(screen.getByText('Durrës')).toBeTruthy();
  });
});
