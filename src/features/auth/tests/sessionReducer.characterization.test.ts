/**
 * Characterization of the app-wide reducer as it was before its split into
 * slices: every action's effect on the state. Kept unchanged by the split.
 * The last slice, the session, now lives in the auth feature (sessionReducer
 * behind its store), so the test moved here and imports it under the old name.
 */
import { describe, expect, it } from 'vitest';
import { sessionReducer as appReducer, signedOutSession } from '@/src/features/auth';
import type { AppState, User } from '@/src/shared/types/models';

const user = { id: 'u1', name: 'Ana', email: 'ana@example.com' } as unknown as User;
const initialState = signedOutSession(false);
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

// The app-wide windows moved out of the app state into src/app/store/dialogsStore;
// the assertions are in src/app/store/tests/dialogsStore.test.ts.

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
      // The never-set `user: null` field is gone from the session (readers used currentUser).
      onboardingComplete: true, isSessionExpiredModalOpen: false,
    });
  });
});
