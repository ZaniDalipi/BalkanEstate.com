import React from 'react';
import { useTranslation } from 'react-i18next';
import { Animated } from '@/src/components/ui/Animations';
import DurationPills from '../shared/DurationPills';
import ListingPickerPanel from '../shared/ListingPickerPanel';
import { promoDurationOptions } from '../shared/promoDurations';
import SpecialOfferCard from './SpecialOfferCard';
import { useScrollToChosenOffer } from './useScrollToChosenOffer';
import { offerPrice } from '../../../domain/promotionPricing';
import type { PromoDuration, PromotionPlan, UserListing } from '../../../domain/pricingTypes';

interface SpecialOffersSectionProps {
  dispatch: React.ComponentProps<typeof ListingPickerPanel>['dispatch'];
  isAuthenticated: boolean;
  specialOffers: PromotionPlan[];
  selectedOfferId: string | null;
  setSelectedOfferId: (id: string | null) => void;
  selectedListing: UserListing | null;
  setSelectedListing: (listing: UserListing | null) => void;
  selectedDuration: PromoDuration;
  setSelectedDuration: (duration: PromoDuration) => void;
  loadingListings: boolean;
  userListings: UserListing[];
  onSelectOffer: (offerId: string) => void;
  onSelectListingForPromotion: (listing: UserListing) => void;
  onPurchasePromotion: () => void;
}

const gridClass = (count: number) =>
  count === 1 ? 'max-w-md mx-auto' : count === 2 ? 'md:grid-cols-2 max-w-3xl mx-auto' : 'md:grid-cols-3';

/** Limited-time deals on listing promotions (on the "Highlight" tab). */
const SpecialOffersSection: React.FC<SpecialOffersSectionProps> = (p) => {
  const { t } = useTranslation(['pricing', 'common']);
  const sectionRef = useScrollToChosenOffer(p.selectedOfferId, p.specialOffers.length);

  if (p.specialOffers.length === 0) return null;
  const selectedOffer = p.specialOffers.find((o) => o.id === p.selectedOfferId);

  return (
    <div ref={sectionRef}>
      <Animated variant="fadeInUp" className="max-w-5xl mx-auto mt-12">
        <div className="text-center mb-8">
          <h3 className="text-2xl font-bold text-gray-900">
            {t('pricing:specialOffers.title', 'Special Offers')}
          </h3>
          <p className="mt-2 text-gray-600">
            {t('pricing:specialOffers.subtitle', 'Limited-time deals on listing promotions')}
          </p>
        </div>

        <DurationPills options={promoDurationOptions(t)} selected={p.selectedDuration} onSelect={p.setSelectedDuration} />

        {p.selectedOfferId && selectedOffer && (
          <ListingPickerPanel
            t={t}
            title={t('pricing:specialOffers.selectListing', 'Select a listing to promote with {{name}}', { name: selectedOffer.name })}
            onClose={() => { p.setSelectedOfferId(null); p.setSelectedListing(null); }}
            closeButton={{ className: 'text-gray-500 hover:text-gray-700 text-xl leading-none', glyph: '×' }}
            dispatch={p.dispatch}
            isAuthenticated={p.isAuthenticated}
            loadingListings={p.loadingListings}
            userListings={p.userListings}
            selectedListing={p.selectedListing}
            onSelectListing={p.onSelectListingForPromotion}
            purchase={{
              price: offerPrice(selectedOffer.pricing, p.selectedDuration),
              duration: p.selectedDuration,
              barClassName: 'bg-rose-50 border-rose-200',
              buttonClassName: 'bg-rose-500 hover:bg-rose-600',
              onPurchase: p.onPurchasePromotion,
            }}
          />
        )}

        <div className={`grid grid-cols-1 ${gridClass(p.specialOffers.length)} gap-6`}>
          {p.specialOffers.map((offer, index) => (
            <SpecialOfferCard
              key={offer.id}
              t={t}
              offer={offer}
              index={index}
              duration={p.selectedDuration}
              isSelected={p.selectedOfferId === offer.id}
              onSelect={p.onSelectOffer}
            />
          ))}
        </div>
      </Animated>
    </div>
  );
};

export default SpecialOffersSection;
