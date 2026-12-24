import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAppContext } from '@/src/app/providers/AppContext';
import { CONTACT_CONFIG } from '@/src/shared/config/contact';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { usePricingPageData } from './usePricingData';
import { usePlanCheckout } from './usePlanCheckout';
import { usePromotionChoices } from './usePromotionChoices';
import { planProducts } from '../../domain/productCatalogue';
import { isActivePlan, isPlanDisabled } from '../../domain/planLevels';
import { badgeColor, billingLabel, checkoutRole, formatLimit, tabFromSearch } from '../../domain/pricingFormat';
import type { PricingTab } from '../../domain/pricingTypes';

export { formatLimit } from '../../domain/pricingFormat';
export { GAME_DISCOUNT_PLANS } from '../../domain/gameDiscount';
export type { UserListing } from '../../domain/pricingTypes';

/** The pricing page's state: the tab, the data, the checkout and the promotion choices. */
export function usePricingPage() {
  const { t } = useTranslation(['pricing', 'common']);
  const { state, dispatch } = useAppContext();
  const [activeTab, setActiveTab] = useState<PricingTab>(() => tabFromSearch(window.location.search));
  const [showContactOptions, setShowContactOptions] = useState(false);

  const data = usePricingPageData(activeTab, state.isAuthenticated);
  const checkout = usePlanCheckout(activeTab);
  const promotion = usePromotionChoices(data, checkout.openCheckout);
  const user = state.currentUser;

  return {
    t,
    state,
    dispatch,
    activeTab,
    setActiveTab,
    showContactOptions,
    setShowContactOptions,
    ...checkout,
    ...promotion,
    // Data
    products: data.products,
    loading: data.isLoadingProducts,
    error: data.productsError ? t('pricing:error.loadFailed', 'Failed to load pricing plans') : null,
    loadingPlans: data.isLoadingPromotionPlans,
    userListings: data.userListings,
    loadingListings: data.isLoadingUserListings,
    isRefetching: data.isRefetching,
    agencyFeaturePlans: data.agencyFeaturePlans,
    specialOffers: data.specialOffers,
    ...planProducts(data.products, data.allProducts),
    // Sales contact
    salesEmail: CONTACT_CONFIG.email.sales,
    salesPhone: CONTACT_CONFIG.phone.primary,
    // Helpers
    formatLimit,
    getBadgeColor: badgeColor,
    getBillingLabel: billingLabel,
    getUserRole: () => checkoutRole(user),
    isActivePlan: (productId: string) => isActivePlan(user, productId, new Date()),
    isPlanDisabled: (productId: string) => isPlanDisabled(user, productId, new Date()),
    // Navigation
    handleBack: () => navigate(paths.home(), { direction: 'back' }),
    handleLegalNavigation: (page: 'terms' | 'privacy' | 'refund') => navigate(paths[page]()),
  };
}

export type PricingPageState = ReturnType<typeof usePricingPage>;
