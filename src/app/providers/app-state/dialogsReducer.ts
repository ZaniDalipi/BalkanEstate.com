import type { SliceReducer } from './sliceReducer';

/** The app-wide windows (sign-in, pricing, alerts …) and what they carry. */
export const dialogsReducer: SliceReducer = (state, action) => {
  switch (action.type) {
    case 'TOGGLE_PRICING_MODAL':
      return {
        ...state,
        isPricingModalOpen: action.payload.isOpen,
        isFirstLoginOffer: action.payload.isOffer ?? state.isFirstLoginOffer,
        isAgencyCreationMode: action.payload.isAgencyMode ?? false,
      };
    case 'TOGGLE_SUBSCRIPTION_MODAL':
      return { ...state, isSubscriptionModalOpen: action.payload.isOpen, subscriptionEmail: action.payload.email || state.subscriptionEmail };
    case 'TOGGLE_ENTERPRISE_MODAL':
      return { ...state, isEnterpriseModalOpen: action.payload };
    case 'TOGGLE_AUTH_MODAL':
      return { ...state, isAuthModalOpen: action.payload.isOpen, authModalView: action.payload.isOpen ? (action.payload.view || 'login') : state.authModalView };
    case 'SET_AUTH_MODAL_VIEW':
      return { ...state, authModalView: action.payload };
    case 'TOGGLE_LISTING_LIMIT_WARNING':
      return { ...state, isListingLimitWarningOpen: action.payload };
    case 'TOGGLE_DISCOUNT_GAME':
      return { ...state, isDiscountGameOpen: action.payload };
    case 'SET_ACTIVE_DISCOUNT':
      return { ...state, activeDiscount: action.payload };
    case 'SHOW_ALERT':
      return { ...state, alertDialog: { isOpen: true, type: action.payload.type, title: action.payload.title, message: action.payload.message } };
    case 'HIDE_ALERT':
      return { ...state, alertDialog: null };
    case 'SET_PENDING_PROPERTY':
      return { ...state, pendingProperty: action.payload };
    case 'SET_PENDING_SUBSCRIPTION':
      return { ...state, pendingSubscription: action.payload };
    case 'SET_PENDING_AGENCY_DATA':
      return { ...state, pendingAgencyData: action.payload };
    default:
      return null;
  }
};
