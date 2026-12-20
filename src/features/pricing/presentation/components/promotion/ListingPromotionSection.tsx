import React from 'react';
import { Animated } from '@/src/components/ui/Animations';
import { SoftIcon } from '@/src/shared/illustrations';
import DurationPills from '../shared/DurationPills';
import ListingPickerPanel from '../shared/ListingPickerPanel';
import { promoDurationOptions } from '../shared/promoDurations';
import PromoTierGrid from './PromoTierGrid';
import { tierLabel } from '../../../domain/promotionPricing';
import type { PromoDuration, PromoTier, UserListing } from '../../../domain/pricingTypes';
import type { PricingT } from '../shared/pricingT';

interface ListingPromotionSectionProps {
  t: PricingT;
  dispatch: React.ComponentProps<typeof ListingPickerPanel>['dispatch'];
  isAuthenticated: boolean;
  selectedPromoTier: PromoTier | null;
  setSelectedPromoTier: (tier: PromoTier | null) => void;
  selectedListing: UserListing | null;
  setSelectedListing: (listing: UserListing | null) => void;
  selectedDuration: PromoDuration;
  setSelectedDuration: (duration: PromoDuration) => void;
  loadingListings: boolean;
  userListings: UserListing[];
  getPromotionPrice: (tier: string, duration: number) => number;
  onPromoteListing: (tier: PromoTier) => void;
  onSelectListingForPromotion: (listing: UserListing) => void;
  onPurchasePromotion: () => void;
}

const DAYS: PromoDuration[] = [7, 30, 90];

/** The "Highlight" tab: promote one of the user's listings for 7, 30 or 90 days. */
const ListingPromotionSection: React.FC<ListingPromotionSectionProps> = (p) => {
  const { t, selectedPromoTier, selectedDuration } = p;
  return (
    <Animated variant="fadeInUp" className="max-w-5xl mx-auto">
      <div className="text-center mb-8">
        <h3 className="text-2xl font-bold text-gray-900">{t('pricing:listing.title', 'Listing Promotion Plans')}</h3>
        <p className="mt-2 text-gray-600">{t('pricing:listing.subtitle', 'Boost your property listings to get more visibility and inquiries')}</p>
      </div>

      <DurationPills options={promoDurationOptions(t)} selected={selectedDuration} onSelect={p.setSelectedDuration} />

      {selectedPromoTier && (
        <ListingPickerPanel
          t={t}
          title={t('pricing:listing.selectToPromoteWith', 'Select a listing to promote with {{tier}}', { tier: tierLabel(selectedPromoTier) })}
          onClose={() => { p.setSelectedPromoTier(null); p.setSelectedListing(null); }}
          closeButton={{ className: 'text-gray-500 hover:text-gray-700', glyph: '✕' }}
          dispatch={p.dispatch}
          isAuthenticated={p.isAuthenticated}
          loadingListings={p.loadingListings}
          userListings={p.userListings}
          selectedListing={p.selectedListing}
          onSelectListing={p.onSelectListingForPromotion}
          beforeListings={
            <div className="mb-4 flex items-center gap-2 justify-center">
              <span className="text-sm text-gray-600">{t('pricing:listing.durationLabel', 'Duration:')}</span>
              {DAYS.map((days) => (
                <button
                  key={days}
                  onClick={() => p.setSelectedDuration(days)}
                  className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all ${
                    selectedDuration === days
                      ? 'bg-primary text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {t('pricing:listing.daysCount', '{{count}} days', { count: days })}
                </button>
              ))}
            </div>
          }
          purchase={{
            price: p.getPromotionPrice(selectedPromoTier, selectedDuration),
            duration: selectedDuration,
            barClassName: 'bg-blue-50 border-purple-200',
            buttonClassName: 'bg-primary hover:bg-primary-dark',
            onPurchase: p.onPurchasePromotion,
          }}
        />
      )}

      <PromoTierGrid t={t} selectedTier={selectedPromoTier} duration={selectedDuration} priceOf={p.getPromotionPrice} onPick={p.onPromoteListing} />

      {/* How it works */}
      <div className="mt-8 bg-amber-50 rounded-2xl p-6 border border-amber-200">
        <div className="flex items-start gap-3">
          <SoftIcon name="lightbulb" className="w-10 h-10 flex-shrink-0" />
          <div>
            <h4 className="font-bold text-gray-900">{t('pricing:listing.howItWorks', 'How it works:')}</h4>
            <p className="text-sm text-gray-600 mt-1">
              {t('pricing:listing.howItWorksDescription', 'Click on a promotion tier above to get started, or create a listing first.')}
            </p>
          </div>
        </div>
      </div>
    </Animated>
  );
};

export default ListingPromotionSection;
