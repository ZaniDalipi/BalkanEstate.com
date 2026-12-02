// UI Store - Client-side UI state with Zustand
// Manages modals, sidebars, and UI preferences

import { create } from 'zustand';
import { createJSONStorage, devtools, persist } from 'zustand/middleware';
import { useShallow } from 'zustand/react/shallow';
import { safeLocalStorage } from '../../infrastructure/storage/safeLocalStorage';
import { readCollapsedPreference } from '@/src/features/search/splitView/listCollapse';

export type AuthModalView = 'login' | 'signup' | 'forgotPassword' | 'forgotPasswordSuccess' | 'phoneCode' | 'phoneDetails';
export type AppView = 'search' | 'explore-cities' | 'city-dashboard' | 'saved-searches' | 'saved-properties' | 'inbox' | 'account' | 'create-listing' | 'my-listings' | 'agents' | 'agencies' | 'agentProfile' | 'agencyDetail' | 'admin' | 'analytics' | 'reset-password' | 'verify-email' | 'valuation' | 'mortgage-calculator' | 'pricing' | 'how-it-works' | 'privacy' | 'terms' | 'cookies' | 'refund' | 'createAgency' | 'createAgencyPayment' | 'createAgencyConfirm' | 'not-found';

interface UIState {
  // Modal states
  isAuthModalOpen: boolean;
  authModalView: AuthModalView;
  isPricingModalOpen: boolean;
  isSubscriptionModalOpen: boolean;
  isEnterpriseModalOpen: boolean;
  isFiltersOpen: boolean;
  isListingLimitWarningOpen: boolean;
  isDiscountGameOpen: boolean;

  // Active selections
  selectedPropertyId: string | null;
  selectedAgentId: string | null;
  selectedAgencyId: string | null;
  activeView: AppView;
  activeConversationId: string | null;

  // UI flags
  isFirstLoginOffer: boolean;
  isAgencyCreationMode: boolean;

  // Preferences (remembered on this device)
  /** Search, Rentals and Villas: the list is folded away so the map fills the page (split view only). */
  isSearchListCollapsed: boolean;

  // Actions - Modals
  openAuthModal: (view?: AuthModalView) => void;
  closeAuthModal: () => void;
  setAuthModalView: (view: AuthModalView) => void;
  openPricingModal: (isOffer?: boolean, isAgencyMode?: boolean) => void;
  closePricingModal: () => void;
  openSubscriptionModal: () => void;
  closeSubscriptionModal: () => void;
  openEnterpriseModal: () => void;
  closeEnterpriseModal: () => void;
  toggleFilters: () => void;
  openListingLimitWarning: () => void;
  closeListingLimitWarning: () => void;
  openDiscountGame: () => void;
  closeDiscountGame: () => void;

  // Actions - Selections
  setSelectedProperty: (id: string | null) => void;
  setSelectedAgent: (id: string | null) => void;
  setSelectedAgency: (id: string | null) => void;
  setActiveView: (view: AppView) => void;
  setActiveConversation: (id: string | null) => void;

  // Actions - Flags
  setFirstLoginOffer: (value: boolean) => void;
  setAgencyCreationMode: (value: boolean) => void;

  // Actions - Preferences
  setSearchListCollapsed: (value: boolean) => void;
}

export const useUIStore = create<UIState>()(
  devtools(
    persist(
      (set) => ({
        // Initial state
        isAuthModalOpen: false,
        authModalView: 'login',
        isPricingModalOpen: false,
        isSubscriptionModalOpen: false,
        isEnterpriseModalOpen: false,
        isFiltersOpen: false,
        isListingLimitWarningOpen: false,
        isDiscountGameOpen: false,
        selectedPropertyId: null,
        selectedAgentId: null,
        selectedAgencyId: null,
        activeView: 'search',
        activeConversationId: null,
        isFirstLoginOffer: false,
        isAgencyCreationMode: false,
        isSearchListCollapsed: false,

        // Modal actions
        openAuthModal: (view = 'login') => set({ isAuthModalOpen: true, authModalView: view }),
        closeAuthModal: () => set({ isAuthModalOpen: false }),
        setAuthModalView: (view) => set({ authModalView: view }),

        openPricingModal: (isOffer = false, isAgencyMode = false) =>
          set({
            isPricingModalOpen: true,
            isFirstLoginOffer: isOffer,
            isAgencyCreationMode: isAgencyMode
          }),
        closePricingModal: () => set({ isPricingModalOpen: false }),

        openSubscriptionModal: () => set({ isSubscriptionModalOpen: true }),
        closeSubscriptionModal: () => set({ isSubscriptionModalOpen: false }),

        openEnterpriseModal: () => set({ isEnterpriseModalOpen: true }),
        closeEnterpriseModal: () => set({ isEnterpriseModalOpen: false }),

        toggleFilters: () => set((state) => ({ isFiltersOpen: !state.isFiltersOpen })),

        openListingLimitWarning: () => set({ isListingLimitWarningOpen: true }),
        closeListingLimitWarning: () => set({ isListingLimitWarningOpen: false }),

        openDiscountGame: () => set({ isDiscountGameOpen: true }),
        closeDiscountGame: () => set({ isDiscountGameOpen: false }),

        // Selection actions
        setSelectedProperty: (id) => set({ selectedPropertyId: id }),
        setSelectedAgent: (id) => set({ selectedAgentId: id }),
        setSelectedAgency: (id) => set({ selectedAgencyId: id }),
        setActiveView: (view) => set({ activeView: view }),
        setActiveConversation: (id) => set({ activeConversationId: id }),

        // Flag actions
        setFirstLoginOffer: (value) => set({ isFirstLoginOffer: value }),
        setAgencyCreationMode: (value) => set({ isAgencyCreationMode: value }),

        // Preference actions
        setSearchListCollapsed: (value) => set({ isSearchListCollapsed: value }),
      }),
      {
        name: 'ui-store',
        version: 1,
        storage: createJSONStorage(() => safeLocalStorage),
        // Only preferences are remembered: modals and selections start fresh.
        partialize: (state) => ({ isSearchListCollapsed: state.isSearchListCollapsed }),
        // Whatever is in storage is untrusted: keep only a real boolean.
        merge: (persisted, current) => ({ ...current, isSearchListCollapsed: readCollapsedPreference(persisted) }),
      }
    ),
    { name: 'ui-store' }
  )
);

// Selector hooks for better performance
export const useAuthModal = () => useUIStore(useShallow((state) => ({
  isOpen: state.isAuthModalOpen,
  view: state.authModalView,
  open: state.openAuthModal,
  close: state.closeAuthModal,
  setView: state.setAuthModalView,
})));

export const usePricingModal = () => useUIStore(useShallow((state) => ({
  isOpen: state.isPricingModalOpen,
  open: state.openPricingModal,
  close: state.closePricingModal,
})));

export const useSelectedProperty = () => useUIStore(useShallow((state) => ({
  id: state.selectedPropertyId,
  setId: state.setSelectedProperty,
})));
