import { create } from 'zustand';
import type { AuthModalView, PendingSubscription, Property } from '@/src/shared/types/models';

export type AlertKind = 'error' | 'warning' | 'success' | 'info';
export interface AlertContent { type: AlertKind; title: string; message: string }
export interface ActiveDiscount { proYearly: number; proMonthly: number; enterprise: number; code?: string; validUntil?: string }

/** The app-wide windows (sign-in, pricing, alerts …) and what they carry between pages. */
export interface DialogsState {
  isPricingModalOpen: boolean;
  isFirstLoginOffer: boolean;
  /** Agency creation flow: the pricing window shows the Enterprise plan only. */
  isAgencyCreationMode: boolean;
  isSubscriptionModalOpen: boolean;
  subscriptionEmail: string | null;
  isAuthModalOpen: boolean;
  authModalView: AuthModalView;
  pendingProperty: Property | null;
  pendingSubscription: PendingSubscription | null;
  /** Agency form answers (the page's or the dialog's shape), created after the payment. */
  pendingAgencyData: Record<string, unknown> | null;
  activeDiscount: ActiveDiscount | null;
  isListingLimitWarningOpen: boolean;
  isDiscountGameOpen: boolean;
  isEnterpriseModalOpen: boolean;
  alertDialog: (AlertContent & { isOpen: boolean }) | null;
}

const CLOSED: DialogsState = {
  isPricingModalOpen: false, isFirstLoginOffer: false, isAgencyCreationMode: false,
  isSubscriptionModalOpen: false, subscriptionEmail: null,
  isAuthModalOpen: false, authModalView: 'login',
  pendingProperty: null, pendingSubscription: null, pendingAgencyData: null, activeDiscount: null,
  isListingLimitWarningOpen: false, isDiscountGameOpen: false, isEnterpriseModalOpen: false,
  alertDialog: null,
};

const useDialogsStore = create<DialogsState>()(() => CLOSED);
const set = (fn: (s: DialogsState) => Partial<DialogsState>) => useDialogsStore.setState(fn);

/** Every change to the app-wide windows: plain, stable functions (same effects as the old reducer). */
export const dialogActions = {
  /** Opens sign-in on the given screen (login by default). */
  openAuth: (view: AuthModalView = 'login') => set(() => ({ isAuthModalOpen: true, authModalView: view })),
  /** Closes sign-in, keeping the screen it was on. */
  closeAuth: () => set(() => ({ isAuthModalOpen: false })),
  setAuthView: (view: AuthModalView) => set(() => ({ authModalView: view })),
  setPricing: (isOpen: boolean, isOffer?: boolean, isAgencyMode?: boolean) => set((s) => ({
    isPricingModalOpen: isOpen,
    isFirstLoginOffer: isOffer ?? s.isFirstLoginOffer,
    isAgencyCreationMode: isAgencyMode ?? false,
  })),
  setSubscription: (isOpen: boolean, email?: string) =>
    set((s) => ({ isSubscriptionModalOpen: isOpen, subscriptionEmail: email || s.subscriptionEmail })),
  setEnterprise: (isOpen: boolean) => set(() => ({ isEnterpriseModalOpen: isOpen })),
  setListingLimitWarning: (isOpen: boolean) => set(() => ({ isListingLimitWarningOpen: isOpen })),
  setDiscountGame: (isOpen: boolean) => set(() => ({ isDiscountGameOpen: isOpen })),
  setActiveDiscount: (discount: ActiveDiscount | null) => set(() => ({ activeDiscount: discount })),
  showAlert: ({ type, title, message }: AlertContent) => set(() => ({ alertDialog: { isOpen: true, type, title, message } })),
  hideAlert: () => set(() => ({ alertDialog: null })),
  setPendingProperty: (property: Property | null) => set(() => ({ pendingProperty: property })),
  setPendingSubscription: (subscription: PendingSubscription | null) => set(() => ({ pendingSubscription: subscription })),
  setPendingAgencyData: (data: object | null) => set(() => ({ pendingAgencyData: data as Record<string, unknown> | null })),
};

/** One value of the windows' state, re-rendering only when it changes. */
export const useDialogs = <T,>(select: (s: DialogsState) => T): T => useDialogsStore(select);

/** The state now, outside React (tests, flows). */
export const dialogsNow = (): DialogsState => useDialogsStore.getState();

/** Everything closed (tests). */
export const resetDialogs = (): void => useDialogsStore.setState(CLOSED, true);
