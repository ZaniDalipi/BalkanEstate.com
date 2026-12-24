/**
 * Characterization of the app-wide reducer as it was before its split into
 * slices: every action's effect on the state. Kept unchanged by the split.
 */
import { describe, expect, it, vi } from 'vitest';
import { appReducer, initialState } from '@/src/app/providers/AppContext';
import type { AppState, Property, User } from '@/src/shared/types/models';

const user = { id: 'u1', name: 'Ana', email: 'ana@example.com' } as unknown as User;
const prop = (id: string, over: Partial<Property> = {}) => ({ id, sellerId: 's1', status: 'active', ...over }) as unknown as Property;
const base = (over: Partial<AppState> = {}): AppState => ({ ...initialState, ...over });

describe('appReducer: session (characterization)', () => {
  it('starts and completes the auth check', () => {
    const s1 = appReducer(base({ isAuthenticating: false }), { type: 'AUTH_CHECK_START' });
    expect(s1.isAuthenticating).toBe(true);
    const s2 = appReducer(s1, { type: 'AUTH_CHECK_COMPLETE', payload: { isAuthenticated: true, user } });
    expect(s2).toMatchObject({ isAuthenticating: false, isAuthenticated: true, currentUser: user, onboardingComplete: true });
    const s3 = appReducer(s2, { type: 'AUTH_CHECK_COMPLETE', payload: { isAuthenticated: false, user: null } });
    expect(s3).toMatchObject({ isAuthenticating: false, isAuthenticated: false, currentUser: null });
  });

  // The conversations moved to the messaging feature: signing out drops them there
  // (asserted in the auth characterization test), not in this reducer.
  it('signs in (loading user data) and signs out', () => {
    const s1 = appReducer(base({ onboardingComplete: false }), { type: 'SET_AUTH_STATE', payload: { isAuthenticated: true, user } });
    expect(s1).toMatchObject({ isAuthenticated: true, currentUser: user, onboardingComplete: true, isLoadingUserData: true });
    const s2 = appReducer(s1, { type: 'SET_AUTH_STATE', payload: { isAuthenticated: false, user: null } });
    expect(s2).toMatchObject({ isAuthenticated: false, currentUser: null });
  });

  it('loads the user data', () => {
    const s1 = appReducer(base(), { type: 'USER_DATA_LOADING' });
    expect(s1.isLoadingUserData).toBe(true);
    const s2 = appReducer(s1, { type: 'USER_DATA_SUCCESS' });
    expect(s2.isLoadingUserData).toBe(false);
  });

  it('merges user updates only when signed in', () => {
    expect(appReducer(base(), { type: 'UPDATE_USER', payload: { name: 'B' } }).currentUser).toBeNull();
    expect(appReducer(base({ currentUser: user }), { type: 'UPDATE_USER', payload: { name: 'B' } }).currentUser).toMatchObject({ id: 'u1', name: 'B' });
  });

  it('sets the current user and handles session expiry', () => {
    const s1 = appReducer(base(), { type: 'SET_CURRENT_USER', payload: user });
    expect(s1).toMatchObject({ currentUser: user, isAuthenticated: true });
    const s2 = appReducer(s1, { type: 'SESSION_EXPIRED' });
    expect(s2).toMatchObject({ isSessionExpiredModalOpen: true, isAuthenticated: false, currentUser: null });
    expect(appReducer(s2, { type: 'HIDE_SESSION_EXPIRED_MODAL' }).isSessionExpiredModalOpen).toBe(false);
  });

  it('keeps the pending redirect and email verification', () => {
    expect(appReducer(base(), { type: 'SET_PENDING_REDIRECT', payload: 'create-listing' }).pendingRedirect).toBe('create-listing');
    expect(appReducer(base(), { type: 'SET_PENDING_EMAIL_VERIFICATION', payload: 'a@b.c' }).pendingEmailVerification).toBe('a@b.c');
    expect(appReducer(base({ onboardingComplete: false }), { type: 'COMPLETE_ONBOARDING' }).onboardingComplete).toBe(true);
  });
});

describe('appReducer: dialogs (characterization)', () => {
  it('opens the sign-in window on a view, keeping the view when closed', () => {
    const s1 = appReducer(base(), { type: 'TOGGLE_AUTH_MODAL', payload: { isOpen: true, view: 'signup' } });
    expect(s1).toMatchObject({ isAuthModalOpen: true, authModalView: 'signup' });
    const s2 = appReducer(s1, { type: 'TOGGLE_AUTH_MODAL', payload: { isOpen: false } });
    expect(s2).toMatchObject({ isAuthModalOpen: false, authModalView: 'signup' });
    expect(appReducer(s2, { type: 'TOGGLE_AUTH_MODAL', payload: { isOpen: true } }).authModalView).toBe('login');
    expect(appReducer(s2, { type: 'SET_AUTH_MODAL_VIEW', payload: 'forgotPassword' }).authModalView).toBe('forgotPassword');
  });

  it('toggles the pricing and subscription windows', () => {
    const s1 = appReducer(base(), { type: 'TOGGLE_PRICING_MODAL', payload: { isOpen: true, isOffer: true, isAgencyMode: true } });
    expect(s1).toMatchObject({ isPricingModalOpen: true, isFirstLoginOffer: true, isAgencyCreationMode: true });
    const s2 = appReducer(s1, { type: 'TOGGLE_PRICING_MODAL', payload: { isOpen: false } });
    expect(s2).toMatchObject({ isPricingModalOpen: false, isFirstLoginOffer: true, isAgencyCreationMode: false });
    const s3 = appReducer(base({ subscriptionEmail: 'old@x' }), { type: 'TOGGLE_SUBSCRIPTION_MODAL', payload: { isOpen: true } });
    expect(s3).toMatchObject({ isSubscriptionModalOpen: true, subscriptionEmail: 'old@x' });
    expect(appReducer(s3, { type: 'TOGGLE_SUBSCRIPTION_MODAL', payload: { isOpen: true, email: 'n@x' } }).subscriptionEmail).toBe('n@x');
  });

  it('toggles the other app-wide windows', () => {
    expect(appReducer(base(), { type: 'TOGGLE_ENTERPRISE_MODAL', payload: true }).isEnterpriseModalOpen).toBe(true);
    expect(appReducer(base(), { type: 'TOGGLE_LISTING_LIMIT_WARNING', payload: true }).isListingLimitWarningOpen).toBe(true);
    expect(appReducer(base(), { type: 'TOGGLE_DISCOUNT_GAME', payload: true }).isDiscountGameOpen).toBe(true);
    const discount = { proYearly: 10, proMonthly: 5, enterprise: 0 };
    expect(appReducer(base(), { type: 'SET_ACTIVE_DISCOUNT', payload: discount }).activeDiscount).toBe(discount);
  });

  it('shows and hides the alert', () => {
    const s1 = appReducer(base(), { type: 'SHOW_ALERT', payload: { type: 'error', title: 'T', message: 'M' } });
    expect(s1.alertDialog).toEqual({ isOpen: true, type: 'error', title: 'T', message: 'M' });
    expect(appReducer(s1, { type: 'HIDE_ALERT' }).alertDialog).toBeNull();
  });

  it('keeps the pending listing, subscription and agency data', () => {
    const p = prop('p1');
    expect(appReducer(base(), { type: 'SET_PENDING_PROPERTY', payload: p }).pendingProperty).toBe(p);
    const sub = { planName: 'Pro' } as unknown as AppState['pendingSubscription'];
    expect(appReducer(base(), { type: 'SET_PENDING_SUBSCRIPTION', payload: sub }).pendingSubscription).toBe(sub);
    expect(appReducer(base(), { type: 'SET_PENDING_AGENCY_DATA', payload: { name: 'A' } }).pendingAgencyData).toEqual({ name: 'A' });
  });
});

// The loaded listings moved out of the app state into the properties feature;
// the assertions are in src/features/properties/tests/loadedListingsStore.test.ts.

// The comparison list moved out of the app state into the comparison feature;
// its assertions are in src/features/comparison/tests/comparedList.test.tsx.

// The conversations moved out of the app state into the messaging feature; the
// assertions are in src/features/messaging/tests/conversationsStore.test.ts.
// CREATE_OR_ADD_MESSAGE had no dispatcher anywhere and was removed with its test.

// The search page's view state moved into the search feature; its assertions
// are in src/features/search/tests/searchPageStore.test.ts.
describe('appReducer: the rest (characterization)', () => {
  it('leaves the state alone for an unknown action', () => {
    const s = base();
    expect(appReducer(s, { type: 'NOPE' } as unknown as Parameters<typeof appReducer>[1])).toBe(s);
  });

  it('starts from the documented defaults', () => {
    expect(initialState).toMatchObject({
      user: null, onboardingComplete: true, isAuthModalOpen: false, authModalView: 'login',
      alertDialog: null, isSessionExpiredModalOpen: false,
    });
  });
});
