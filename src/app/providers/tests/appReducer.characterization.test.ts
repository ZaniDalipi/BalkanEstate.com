/**
 * Characterization of the app-wide reducer as it was before its split into
 * slices: every action's effect on the state. Kept unchanged by the split.
 */
import { describe, expect, it, vi } from 'vitest';
import { appReducer, initialState } from '@/src/app/providers/AppContext';
import type { AppState, Conversation, Message, Property, User } from '@/src/shared/types/models';

const user = { id: 'u1', name: 'Ana', email: 'ana@example.com' } as unknown as User;
const prop = (id: string, over: Partial<Property> = {}) => ({ id, sellerId: 's1', status: 'active', ...over }) as unknown as Property;
const msg = (id: string) => ({ id, text: 'hi', senderId: 'u2' }) as unknown as Message;
const conv = (id: string, over: Partial<Conversation> = {}) =>
  ({ id, propertyId: 'p1', buyerId: 'u1', sellerId: 's1', participants: ['u1', 's1'], messages: [], buyerUnreadCount: 2, sellerUnreadCount: 3, ...over }) as unknown as Conversation;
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

  it('signs in (loading user data) and signs out (dropping conversations)', () => {
    const s1 = appReducer(base({ onboardingComplete: false }), { type: 'SET_AUTH_STATE', payload: { isAuthenticated: true, user } });
    expect(s1).toMatchObject({ isAuthenticated: true, currentUser: user, onboardingComplete: true, isLoadingUserData: true });
    const s2 = appReducer({ ...s1, conversations: [conv('c1')] }, { type: 'SET_AUTH_STATE', payload: { isAuthenticated: false, user: null } });
    expect(s2).toMatchObject({ isAuthenticated: false, currentUser: null, conversations: [] });
  });

  it('loads the user data', () => {
    const s1 = appReducer(base(), { type: 'USER_DATA_LOADING' });
    expect(s1.isLoadingUserData).toBe(true);
    const s2 = appReducer(s1, { type: 'USER_DATA_SUCCESS', payload: { conversations: [conv('c1')] } });
    expect(s2.isLoadingUserData).toBe(false);
    expect(s2.conversations.map((c) => c.id)).toEqual(['c1']);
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

describe('appReducer: listings (characterization)', () => {
  it('loads the listings', () => {
    const s1 = appReducer(base({ propertiesError: 'x' }), { type: 'PROPERTIES_LOADING' });
    expect(s1).toMatchObject({ isLoadingProperties: true, propertiesError: null });
    expect(appReducer(s1, { type: 'PROPERTIES_SUCCESS', payload: [prop('p1')] })).toMatchObject({ isLoadingProperties: false, properties: [{ id: 'p1' }] });
    expect(appReducer(s1, { type: 'PROPERTIES_ERROR', payload: 'boom' })).toMatchObject({ isLoadingProperties: false, propertiesError: 'boom' });
  });

  it('adds, updates and deletes a listing', () => {
    const s1 = appReducer(base({ properties: [prop('p1')] }), { type: 'ADD_PROPERTY', payload: prop('p2') });
    expect(s1.properties.map((p) => p.id)).toEqual(['p2', 'p1']);
    const s2 = appReducer(s1, { type: 'UPDATE_PROPERTY', payload: prop('p1', { price: 9 } as Partial<Property>) });
    expect(s2.properties[1]).toMatchObject({ id: 'p1', price: 9 });
    expect(appReducer(s2, { type: 'DELETE_PROPERTY', payload: 'p2' }).properties.map((p) => p.id)).toEqual(['p1']);
  });

  it('renews and changes a listing\'s status', () => {
    vi.spyOn(Date, 'now').mockReturnValue(1234);
    const s = base({ properties: [prop('p1'), prop('p2')] });
    expect(appReducer(s, { type: 'RENEW_PROPERTY', payload: 'p1' }).properties[0]).toMatchObject({ lastRenewed: 1234 });
    expect(appReducer(s, { type: 'MARK_PROPERTY_SOLD', payload: 'p1' }).properties[0].status).toBe('sold');
    const rented = appReducer(s, { type: 'MARK_PROPERTY_RENTED', payload: { id: 'p2', rentedAt: 1, rentedUntil: 2 } });
    expect(rented.properties[1]).toMatchObject({ status: 'rented', rentedAt: 1, rentedUntil: 2 });
    const back = appReducer(rented, { type: 'MARK_PROPERTY_AVAILABLE', payload: 'p2' });
    expect(back.properties[1]).toMatchObject({ status: 'active', rentedAt: undefined, rentedUntil: undefined });
    vi.restoreAllMocks();
  });
});

describe('appReducer: comparison (characterization)', () => {
  it('adds up to five distinct listings, removes and clears', () => {
    let s = base();
    for (const id of ['a', 'b', 'a', 'c', 'd', 'e', 'f']) s = appReducer(s, { type: 'ADD_TO_COMPARISON', payload: id });
    expect(s.comparisonList).toEqual(['a', 'b', 'c', 'd', 'e']);
    s = appReducer(s, { type: 'REMOVE_FROM_COMPARISON', payload: 'b' });
    expect(s.comparisonList).toEqual(['a', 'c', 'd', 'e']);
    expect(appReducer(s, { type: 'CLEAR_COMPARISON' }).comparisonList).toEqual([]);
  });
});

describe('appReducer: conversations (characterization)', () => {
  it('adds a conversation once, deletes it and clears the active one', () => {
    const s1 = appReducer(base({ conversations: [conv('c1')] }), { type: 'CREATE_CONVERSATION', payload: conv('c2') });
    expect(s1.conversations.map((c) => c.id)).toEqual(['c2', 'c1']);
    expect(appReducer(s1, { type: 'CREATE_CONVERSATION', payload: conv('c1') })).toBe(s1);
    const s2 = appReducer({ ...s1, activeConversationId: 'c2' }, { type: 'DELETE_CONVERSATION', payload: 'c2' });
    expect(s2).toMatchObject({ activeConversationId: null });
    expect(s2.conversations.map((c) => c.id)).toEqual(['c1']);
    const s3 = appReducer({ ...s1, activeConversationId: 'c1' }, { type: 'DELETE_CONVERSATION', payload: 'c2' });
    expect(s3.activeConversationId).toBe('c1');
    expect(appReducer(base(), { type: 'SET_ACTIVE_CONVERSATION', payload: 'c9' }).activeConversationId).toBe('c9');
  });

  it('adds a message once', () => {
    const s1 = appReducer(base({ conversations: [conv('c1')] }), { type: 'ADD_MESSAGE', payload: { conversationId: 'c1', message: msg('m1') } });
    const s2 = appReducer(s1, { type: 'ADD_MESSAGE', payload: { conversationId: 'c1', message: msg('m1') } });
    expect(s2.conversations[0].messages.map((m) => m.id)).toEqual(['m1']);
  });

  it('adds a message about a listing to its conversation or starts one', () => {
    vi.spyOn(Date, 'now').mockReturnValue(99);
    const s1 = appReducer(base({ conversations: [conv('c1')] }), { type: 'CREATE_OR_ADD_MESSAGE', payload: { propertyId: 'p1', message: msg('m1') } });
    expect(s1.conversations[0].messages.map((m) => m.id)).toEqual(['m1']);
    const none = base();
    expect(appReducer(none, { type: 'CREATE_OR_ADD_MESSAGE', payload: { propertyId: 'p2', message: msg('m1') } })).toBe(none);
    const s2 = appReducer(base({ currentUser: user, properties: [prop('p2')] }), { type: 'CREATE_OR_ADD_MESSAGE', payload: { propertyId: 'p2', message: msg('m1') } });
    expect(s2.conversations[0]).toMatchObject({ id: 'conv-99', propertyId: 'p2', buyerId: 'u1', sellerId: 's1', participants: ['u1', 's1'], createdAt: 99, isRead: false, buyerUnreadCount: 0, sellerUnreadCount: 1 });
    vi.restoreAllMocks();
  });

  it('marks a conversation read for the buyer or the seller', () => {
    const c = conv('c1', { messages: [{ ...msg('m1'), isRead: false }] as Message[] });
    const asBuyer = appReducer(base({ currentUser: user, conversations: [c] }), { type: 'MARK_CONVERSATION_AS_READ', payload: 'c1' });
    expect(asBuyer.conversations[0]).toMatchObject({ buyerUnreadCount: 0, sellerUnreadCount: 3, messages: [{ isRead: true }] });
    const seller = { ...user, id: 's1' } as User;
    const asSeller = appReducer(base({ currentUser: seller, conversations: [c] }), { type: 'MARK_CONVERSATION_AS_READ', payload: 'c1' });
    expect(asSeller.conversations[0]).toMatchObject({ buyerUnreadCount: 2, sellerUnreadCount: 0 });
  });

  it('counts an unread message for the right side', () => {
    const s = base({ conversations: [conv('c1')] });
    expect(appReducer(s, { type: 'INCREMENT_CONVERSATION_UNREAD', payload: { conversationId: 'c1', forUserId: 'u1' } }).conversations[0]).toMatchObject({ buyerUnreadCount: 3, sellerUnreadCount: 3 });
    expect(appReducer(s, { type: 'INCREMENT_CONVERSATION_UNREAD', payload: { conversationId: 'c1', forUserId: 's1' } }).conversations[0]).toMatchObject({ buyerUnreadCount: 2, sellerUnreadCount: 4 });
  });
});

describe('appReducer: search page and the rest (characterization)', () => {
  it('merges the search page state', () => {
    const s = appReducer(base(), { type: 'UPDATE_SEARCH_PAGE_STATE', payload: { isFiltersOpen: true } });
    expect(s.searchPageState).toMatchObject({ isFiltersOpen: true, mobileView: 'map', searchMode: 'manual' });
  });

  it('leaves the state alone for an unknown action', () => {
    const s = base();
    expect(appReducer(s, { type: 'NOPE' } as unknown as Parameters<typeof appReducer>[1])).toBe(s);
  });

  it('starts from the documented defaults', () => {
    expect(initialState).toMatchObject({
      user: null, onboardingComplete: true, isAuthModalOpen: false, authModalView: 'login', properties: [],
      comparisonList: [], conversations: [], activeConversationId: null, alertDialog: null, isSessionExpiredModalOpen: false,
      searchPageState: { mapBoundsJSON: null, mobileView: 'map', searchMode: 'manual', isAiChatModalOpen: false, isFiltersOpen: false, focusMapOnProperty: null },
    });
  });
});
