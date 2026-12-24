/**
 * The app-wide windows, moved out of the app-wide reducer: the same assertions
 * the reducer's characterization test made, against the store.
 */
import { beforeEach, describe, expect, it } from 'vitest';
import type { PendingSubscription, Property } from '@/src/shared/types/models';
import { dialogActions as act, dialogsNow, resetDialogs } from '../dialogsStore';

beforeEach(() => resetDialogs());

describe('the dialogs store', () => {
  it('starts with everything closed', () => {
    expect(dialogsNow()).toMatchObject({ isAuthModalOpen: false, authModalView: 'login', alertDialog: null });
  });

  it('opens the sign-in window on a view, keeping the view when closed', () => {
    act.openAuth('signup');
    expect(dialogsNow()).toMatchObject({ isAuthModalOpen: true, authModalView: 'signup' });
    act.closeAuth();
    expect(dialogsNow()).toMatchObject({ isAuthModalOpen: false, authModalView: 'signup' });
    act.openAuth();
    expect(dialogsNow().authModalView).toBe('login');
    act.setAuthView('forgotPassword');
    expect(dialogsNow().authModalView).toBe('forgotPassword');
  });

  it('toggles the pricing and subscription windows', () => {
    act.setPricing(true, true, true);
    expect(dialogsNow()).toMatchObject({ isPricingModalOpen: true, isFirstLoginOffer: true, isAgencyCreationMode: true });
    act.setPricing(false);
    expect(dialogsNow()).toMatchObject({ isPricingModalOpen: false, isFirstLoginOffer: true, isAgencyCreationMode: false });
    resetDialogs();
    act.setSubscription(false, 'old@x');
    act.setSubscription(true);
    expect(dialogsNow()).toMatchObject({ isSubscriptionModalOpen: true, subscriptionEmail: 'old@x' });
    act.setSubscription(true, 'n@x');
    expect(dialogsNow().subscriptionEmail).toBe('n@x');
  });

  it('toggles the other app-wide windows', () => {
    act.setEnterprise(true);
    act.setListingLimitWarning(true);
    act.setDiscountGame(true);
    const discount = { proYearly: 10, proMonthly: 5, enterprise: 0 };
    act.setActiveDiscount(discount);
    expect(dialogsNow()).toMatchObject({ isEnterpriseModalOpen: true, isListingLimitWarningOpen: true, isDiscountGameOpen: true });
    expect(dialogsNow().activeDiscount).toBe(discount);
  });

  it('shows and hides the alert', () => {
    act.showAlert({ type: 'error', title: 'T', message: 'M' });
    expect(dialogsNow().alertDialog).toEqual({ isOpen: true, type: 'error', title: 'T', message: 'M' });
    act.hideAlert();
    expect(dialogsNow().alertDialog).toBeNull();
  });

  it('keeps the pending listing, subscription and agency data', () => {
    const p = { id: 'p1' } as unknown as Property;
    act.setPendingProperty(p);
    expect(dialogsNow().pendingProperty).toBe(p);
    const sub = { planName: 'Pro' } as unknown as PendingSubscription;
    act.setPendingSubscription(sub);
    expect(dialogsNow().pendingSubscription).toBe(sub);
    act.setPendingAgencyData({ name: 'A' });
    expect(dialogsNow().pendingAgencyData).toEqual({ name: 'A' });
  });
});
