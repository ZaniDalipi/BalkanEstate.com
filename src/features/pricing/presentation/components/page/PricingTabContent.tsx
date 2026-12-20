import React from 'react';
import { ResidencePricingSection } from '@/src/features/developments';
import SellerPlansSection from '../plans/SellerPlansSection';
import BuyerPlansSection from '../plans/BuyerPlansSection';
import ListingPromotionSection from '../promotion/ListingPromotionSection';
import AgencyFeatureSection from '../agency/AgencyFeatureSection';
import SpecialOffersSection from '../offers/SpecialOffersSection';
import PlansSkeleton from './PlansSkeleton';
import PricingLoadError from './PricingLoadError';
import GameDiscountBanner from './GameDiscountBanner';
import type { PricingPageState } from '../../hooks/usePricingPage';

/** What the active tab shows: its plans or promotions, the loading and error states. */
const PricingTabContent: React.FC<{ p: PricingPageState }> = ({ p }) => {
  const { t, activeTab, loading, error } = p;
  const ready = !loading && !error;
  return (
    <>
      {loading && <PlansSkeleton />}
      {error && <PricingLoadError t={t} message={error} />}

      {ready && activeTab === 'seller' && p.gameDiscount && <GameDiscountBanner t={t} discount={p.gameDiscount} />}
      {ready && activeTab === 'seller' && (
        <SellerPlansSection
          discountPercent={p.gameDiscount?.percent || 0}
          t={t}
          proYearlyProduct={p.proYearlyProduct}
          proMonthlyProduct={p.proMonthlyProduct}
          enterpriseProduct={p.enterpriseProduct}
          onPlanSelection={p.handlePlanSelection}
          isActivePlan={p.isActivePlan}
          isPlanDisabled={p.isPlanDisabled}
        />
      )}
      {ready && activeTab === 'buyer' && (
        <BuyerPlansSection
          t={t}
          buyerProduct={p.buyerProduct}
          onPlanSelection={p.handlePlanSelection}
          isActivePlan={p.isActivePlan}
          isPlanDisabled={p.isPlanDisabled}
        />
      )}
      {activeTab === 'listing' && (
        <ListingPromotionSection
          t={t}
          dispatch={p.dispatch}
          isAuthenticated={p.state.isAuthenticated}
          selectedPromoTier={p.selectedPromoTier}
          setSelectedPromoTier={p.setSelectedPromoTier}
          selectedListing={p.selectedListing}
          setSelectedListing={p.setSelectedListing}
          selectedDuration={p.selectedDuration}
          setSelectedDuration={p.setSelectedDuration}
          loadingListings={p.loadingListings}
          userListings={p.userListings}
          getPromotionPrice={p.getPromotionPrice}
          onPromoteListing={p.handlePromoteListing}
          onSelectListingForPromotion={p.handleSelectListingForPromotion}
          onPurchasePromotion={p.handlePurchasePromotion}
        />
      )}
      {activeTab === 'agency' && (
        <AgencyFeatureSection
          t={t}
          currentUserAgencyId={p.state.currentUser?.agencyId}
          agencyFeaturePlans={p.agencyFeaturePlans}
          loadingPlans={p.loadingPlans}
          getAgencyPrice={p.getAgencyPrice}
          selectedAgencyDuration={p.selectedAgencyDuration}
          setSelectedAgencyDuration={p.setSelectedAgencyDuration}
          onAgencyFeature={p.handleAgencyFeature}
          enterpriseProduct={p.enterpriseProduct}
          onPlanSelection={p.handlePlanSelection}
          isActivePlan={p.isActivePlan}
          isPlanDisabled={p.isPlanDisabled}
        />
      )}

      {/* Residences (pay per residence, after a free trial) */}
      {(activeTab === 'seller' || activeTab === 'agency') && <ResidencePricingSection />}

      {p.specialOffers.length > 0 && activeTab === 'listing' && (
        <SpecialOffersSection
          dispatch={p.dispatch}
          isAuthenticated={p.state.isAuthenticated}
          specialOffers={p.specialOffers}
          selectedOfferId={p.selectedOfferId}
          setSelectedOfferId={p.setSelectedOfferId}
          selectedListing={p.selectedListing}
          setSelectedListing={p.setSelectedListing}
          selectedDuration={p.selectedDuration}
          setSelectedDuration={p.setSelectedDuration}
          loadingListings={p.loadingListings}
          userListings={p.userListings}
          onSelectOffer={p.handleSelectOffer}
          onSelectListingForPromotion={p.handleSelectListingForPromotion}
          onPurchasePromotion={p.handlePurchaseSpecialOffer}
        />
      )}

      {/* Only the seller and buyer tabs render from `products`; the listing and agency
          tabs come from promotion plans and carry their own empty states. */}
      {ready && (activeTab === 'seller' || activeTab === 'buyer') && p.products.length === 0 && (
        <div className="text-center py-20">
          <div className="bg-gray-50 rounded-2xl p-8 max-w-md mx-auto">
            <p className="text-gray-600">{t('pricing:noPlans', 'No pricing plans available at the moment.')}</p>
          </div>
        </div>
      )}
    </>
  );
};

export default PricingTabContent;
