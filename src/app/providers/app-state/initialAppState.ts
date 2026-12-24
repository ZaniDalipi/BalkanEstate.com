import type { AppState, SearchPageState } from '../../../shared/types/models';
import { MUNICIPALITY_DATA } from '../../../shared/geo/municipalities';
import { hasLikelyValidSession } from '../../../infrastructure/api/tokenService';

export const initialSearchPageState: SearchPageState = {
  mapBoundsJSON: null,
  // Mobile/tablet defaults to the map view so the first thing users see is the
  // map (e.g. when navigating in from the sidebar). They can toggle to List.
  mobileView: 'map',
  searchMode: 'manual',
  aiChatHistory: [{ sender: 'ai', text: "Hello! Welcome to Balkan Estate. How can I help you find a property today?" }],
  isAiChatModalOpen: false,
  isFiltersOpen: false,
  focusMapOnProperty: null,
};

// Show the FullScreenLoader immediately when the backend has redirected back to
// /auth/callback with an access token. Without this, the main layout flashes for
// one frame before handleOAuthCallback can dispatch AUTH_CHECK_START.
const isOAuthCallbackInProgress =
  typeof window !== 'undefined' &&
  window.location.pathname.includes('auth/callback') &&
  !!new URLSearchParams(window.location.search).get('token');

export const initialState: AppState = {
  user: null,
  onboardingComplete: true,
  // Show the loader when:
  // 1. A likely-valid session exists (session cookie present) → restoring silently
  // 2. An OAuth callback is in progress → token must be verified before rendering
  isAuthenticating: hasLikelyValidSession() || isOAuthCallbackInProgress,
  isPricingModalOpen: false,
  isFirstLoginOffer: false,
  isAgencyCreationMode: false,
  isSubscriptionModalOpen: false,
  pendingEmailVerification: null,
  subscriptionEmail: null,
  isAuthModalOpen: false,
  authModalView: 'login',
  properties: [],
  isLoadingProperties: false,
  propertiesError: null,
  isAuthenticated: false,
  isLoadingUserData: false,
  currentUser: null,
  comparisonList: [],
  conversations: [],
  activeConversationId: null,
  pendingProperty: null,
  pendingSubscription: null,
  pendingAgencyData: null,
  searchPageState: initialSearchPageState,
  activeDiscount: null,
  isListingLimitWarningOpen: false,
  isDiscountGameOpen: false,
  isEnterpriseModalOpen: false,
  allMunicipalities: MUNICIPALITY_DATA,
  pendingRedirect: null,
  alertDialog: null,
  isSessionExpiredModalOpen: false,
};
