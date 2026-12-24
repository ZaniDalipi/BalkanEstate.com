/**
 * Test harness for the app-wide windows, moved out of the app reducer (AppContext split,
 * step 5): records every dialogActions call into the test's `dispatch` mock as the action
 * the old reducer took, so the characterization tests keep their assertions unchanged.
 * The calls still change the store. `dialogsDirect` changes the store without recording
 * (a test standing in for the state the old context mock held).
 */
import { vi } from 'vitest';
import { dialogActions } from '../dialogsStore';

type Actions = typeof dialogActions;
export const dialogsDirect: Actions = { ...dialogActions };

const asAction: { [K in keyof Actions]: (...args: Parameters<Actions[K]>) => unknown } = {
  openAuth: (view) => ({ type: 'TOGGLE_AUTH_MODAL', payload: view === undefined ? { isOpen: true } : { isOpen: true, view } }),
  closeAuth: () => ({ type: 'TOGGLE_AUTH_MODAL', payload: { isOpen: false } }),
  setAuthView: (view) => ({ type: 'SET_AUTH_MODAL_VIEW', payload: view }),
  setPricing: (isOpen, isOffer, isAgencyMode) => ({
    type: 'TOGGLE_PRICING_MODAL',
    payload: { isOpen, ...(isOffer === undefined ? {} : { isOffer }), ...(isAgencyMode === undefined ? {} : { isAgencyMode }) },
  }),
  setSubscription: (isOpen, email) => ({ type: 'TOGGLE_SUBSCRIPTION_MODAL', payload: email === undefined ? { isOpen } : { isOpen, email } }),
  setEnterprise: (isOpen) => ({ type: 'TOGGLE_ENTERPRISE_MODAL', payload: isOpen }),
  setListingLimitWarning: (isOpen) => ({ type: 'TOGGLE_LISTING_LIMIT_WARNING', payload: isOpen }),
  setDiscountGame: (isOpen) => ({ type: 'TOGGLE_DISCOUNT_GAME', payload: isOpen }),
  setActiveDiscount: (discount) => ({ type: 'SET_ACTIVE_DISCOUNT', payload: discount }),
  showAlert: (alert) => ({ type: 'SHOW_ALERT', payload: alert }),
  hideAlert: () => ({ type: 'HIDE_ALERT' }),
  setPendingProperty: (property) => ({ type: 'SET_PENDING_PROPERTY', payload: property }),
  setPendingSubscription: (subscription) => ({ type: 'SET_PENDING_SUBSCRIPTION', payload: subscription }),
  setPendingAgencyData: (data) => ({ type: 'SET_PENDING_AGENCY_DATA', payload: data }),
};

/** Records each window change into `dispatch` (call in beforeEach; safe to call again). */
export function recordDialogActions(dispatch: (action: never) => unknown): void {
  for (const key of Object.keys(asAction) as (keyof Actions)[]) {
    const original = dialogsDirect[key] as (...args: unknown[]) => void;
    const toAction = asAction[key] as (...args: unknown[]) => unknown;
    vi.spyOn(dialogActions, key).mockImplementation(((...args: unknown[]) => {
      dispatch(toAction(...args) as never);
      original(...args);
    }) as never);
  }
}
