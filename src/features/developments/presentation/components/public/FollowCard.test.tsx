import { beforeEach, describe, expect, it, vi } from 'vitest';
import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { DevelopmentFollow } from '../../../domain/types';
import { FollowCard } from './FollowCard';

vi.mock('react-i18next', async () => (await import('./explorer/__tests__/i18nMock')).default);

const h = vi.hoisted(() => ({
  authed: true,
  following: false,
  follow: undefined as undefined | Partial<DevelopmentFollow>,
  save: vi.fn(),
  unfollow: vi.fn(),
  signIn: vi.fn(),
  afterSignIn: null as null | { onFollow: () => void },
}));

vi.mock('@/src/app/providers/AppContext', () => ({
  useAppContext: () => ({ state: { isAuthenticated: h.authed }, dispatch: vi.fn() }),
}));
vi.mock('../../hooks', () => ({
  useFollow: () => ({
    following: h.following,
    follow: h.follow,
    isKnown: true,
    save: h.save,
    isSaving: false,
    unfollow: h.unfollow,
    isUnfollowing: false,
  }),
  useFollowAfterSignIn: (_slug: string, _s: unknown, onFollow: () => void) => {
    h.afterSignIn = { onFollow };
    return h.signIn;
  },
}));

const DEFAULT_PREFS = { newUnits: true, priceReductions: true, availabilityChanges: true, newBuildings: false };

const renderCard = () => render(<FollowCard slug="plaza" developmentName="Plaza" />);
const numbers = () => screen.getAllByRole('spinbutton') as HTMLInputElement[];

describe('FollowCard (characterization)', () => {
  beforeEach(() => {
    h.authed = true;
    h.following = false;
    h.follow = undefined;
    h.save = vi.fn().mockResolvedValue(undefined);
    h.unfollow = vi.fn();
    h.signIn = vi.fn();
    h.afterSignIn = null;
  });

  it('signed out: shows the hint and a sign-in button that starts the follow-after-sign-in flow', () => {
    h.authed = false;
    renderCard();
    expect(screen.getByText('follow.signedOutHint')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'follow.signIn' }));
    expect(h.signIn).toHaveBeenCalledTimes(1);
  });

  it('signed in, not following: Follow saves the default preferences and no filters', async () => {
    renderCard();
    expect(screen.getByText('follow.hint')).toBeInTheDocument();
    expect(screen.queryByText('follow.prefsHeading')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'follow.follow' }));
    await waitFor(() => expect(h.save).toHaveBeenCalledWith({ preferences: DEFAULT_PREFS, filters: {} }));
  });

  it('the follow-after-sign-in callback is the same Follow action', async () => {
    renderCard();
    h.afterSignIn!.onFollow();
    await waitFor(() => expect(h.save).toHaveBeenCalledWith({ preferences: DEFAULT_PREFS, filters: {} }));
  });

  it('following: hydrates preferences and filters from the saved follow', () => {
    h.following = true;
    h.follow = { preferences: { ...DEFAULT_PREFS, newBuildings: true }, filters: { minBeds: 2, maxPrice: 300000 } };
    renderCard();
    expect((screen.getByLabelText('follow.prefs.newBuildings') as HTMLInputElement).checked).toBe(true);
    const [minBeds, maxBeds, minPrice, maxPrice] = numbers();
    expect(minBeds.value).toBe('2');
    expect(maxBeds.value).toBe('');
    expect(minPrice.value).toBe('');
    expect(maxPrice.value).toBe('300000');
  });

  it('following: saves the edited preferences and the parsed filters, then shows "saved"', async () => {
    h.following = true;
    renderCard();
    fireEvent.click(screen.getByLabelText('follow.prefs.priceReductions'));
    const [minBeds, , , maxPrice, minArea] = numbers();
    fireEvent.change(minBeds, { target: { value: '1' } });
    fireEvent.change(maxPrice, { target: { value: '250000' } });
    fireEvent.change(minArea, { target: { value: '-5' } });
    fireEvent.click(screen.getByRole('button', { name: 'follow.savePrefs' }));
    await waitFor(() =>
      expect(h.save).toHaveBeenCalledWith({
        preferences: { ...DEFAULT_PREFS, priceReductions: false },
        filters: { minBeds: 1, maxPrice: 250000, minArea: undefined },
      })
    );
    expect(await screen.findByText('follow.saved')).toBeInTheDocument();
  });

  it.each([
    [0, 1, 'follow.errBeds'],
    [2, 3, 'follow.errPrice'],
    [4, 5, 'follow.errArea'],
  ])('following: a min above its max (inputs %i/%i) shows %s and saves nothing', async (minIdx, maxIdx, message) => {
    h.following = true;
    renderCard();
    fireEvent.change(numbers()[minIdx], { target: { value: '9' } });
    fireEvent.change(numbers()[maxIdx], { target: { value: '3' } });
    fireEvent.click(screen.getByRole('button', { name: 'follow.savePrefs' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(message);
    expect(h.save).not.toHaveBeenCalled();
  });

  it('following: a failed save shows the generic error', async () => {
    h.following = true;
    h.save = vi.fn().mockRejectedValue(new Error('down'));
    renderCard();
    fireEvent.click(screen.getByRole('button', { name: 'follow.savePrefs' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('errors.generic');
    expect(screen.queryByText('follow.saved')).not.toBeInTheDocument();
  });

  it('following: Unfollow calls unfollow', () => {
    h.following = true;
    renderCard();
    fireEvent.click(screen.getByRole('button', { name: 'follow.unfollow' }));
    expect(h.unfollow).toHaveBeenCalledTimes(1);
  });
});
