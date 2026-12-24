import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAppContext } from '@/src/app/providers/AppContext';
import { agencyCheckout, agencyPrice, offerCheckout, promotionCheckout, promotionPrice } from '../../domain/promotionPricing';
import { offerFromSearch } from '../../domain/pricingFormat';
import type { AgencyDuration, PromoDuration, PromoTier, PromotionPlan, SelectedPlan, UserListing } from '../../domain/pricingTypes';

interface PromotionPlans {
  listingPromotionPlans: PromotionPlan[];
  agencyFeaturePlans: PromotionPlan[];
  specialOffers: PromotionPlan[];
}

/**
 * The listing promotion, special offer and agency featuring choices, and the
 * checkout each opens.
 */
export function usePromotionChoices(plans: PromotionPlans, openCheckout: (plan: SelectedPlan) => void) {
  const { t } = useTranslation(['pricing', 'common']);
  const { state, dispatch } = useAppContext();
  const [selectedPromoTier, setSelectedPromoTier] = useState<PromoTier | null>(null);
  const [selectedListing, setSelectedListing] = useState<UserListing | null>(null);
  const [selectedDuration, setSelectedDuration] = useState<PromoDuration>(30);
  const [selectedAgencyDuration, setSelectedAgencyDuration] = useState<AgencyDuration>(28);
  const [includeMapMarker, setIncludeMapMarker] = useState(false);
  // A special offer can be picked from a link (e.g. the home page's offers).
  const [selectedOfferId, setSelectedOfferId] = useState<string | null>(() => offerFromSearch(window.location.search));

  const askToSignIn = () => dispatch({ type: 'TOGGLE_AUTH_MODAL', payload: { isOpen: true, view: 'login' } });

  const handlePromoteListing = (tier: PromoTier) => {
    if (!state.isAuthenticated) return askToSignIn();
    setSelectedPromoTier(tier);
  };

  const handlePurchasePromotion = () => {
    if (!selectedListing || !selectedPromoTier) return;
    openCheckout(promotionCheckout(plans.listingPromotionPlans, selectedPromoTier, selectedDuration));
  };

  const handleSelectOffer = (offerId: string) => {
    if (!state.isAuthenticated) return askToSignIn();
    setSelectedOfferId(offerId);
    setSelectedListing(null);
  };

  const handlePurchaseSpecialOffer = () => {
    if (!selectedListing || !selectedOfferId) return;
    const offer = plans.specialOffers.find((o) => o.id === selectedOfferId);
    if (offer) openCheckout(offerCheckout(offer, selectedDuration));
  };

  const handleAgencyFeature = (tier: string) => {
    if (!state.isAuthenticated) return askToSignIn();
    // An agency is needed to feature it.
    if (!state.currentUser?.agencyId) {
      dispatch({
        type: 'SHOW_ALERT',
        payload: {
          type: 'warning',
          title: t('pricing:agency.needAgency', "Don't have an agency yet?"),
          message: t('pricing:agency.needAgencyDescription', 'Subscribe to our Enterprise plan to create your agency and unlock these features.'),
        },
      });
      return;
    }
    openCheckout(agencyCheckout(plans.agencyFeaturePlans, tier, selectedAgencyDuration));
  };

  return {
    selectedPromoTier,
    setSelectedPromoTier,
    selectedListing,
    setSelectedListing,
    selectedDuration,
    setSelectedDuration,
    selectedAgencyDuration,
    setSelectedAgencyDuration,
    includeMapMarker,
    setIncludeMapMarker,
    selectedOfferId,
    setSelectedOfferId,
    getPromotionPrice: (tier: string, duration: number) => promotionPrice(plans.listingPromotionPlans, tier, duration),
    getAgencyPrice: (tier: string, duration: number) => agencyPrice(plans.agencyFeaturePlans, tier, duration),
    handlePromoteListing,
    handleSelectListingForPromotion: setSelectedListing,
    handlePurchasePromotion,
    handleSelectOffer,
    handlePurchaseSpecialOffer,
    handleAgencyFeature,
  };
}
