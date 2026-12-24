import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Property } from '@/src/shared/types';
import { QueryErrorBoundary } from '@/src/app/components';
import SimilarProperties from '@/src/features/property-details/presentation/components/listing/SimilarProperties';
import { FeaturedAgencies } from '@/src/features/agencies';
import { RentalTermsSection, RentalHistorySection, RentalRulesByCountry } from '@/src/features/rental';
import { AdSlot } from '@/src/features/promo';
import PropertyPriceHistory from '../../components/PropertyPriceHistory';
import NeighborhoodPrices from '../../components/area-prices/NeighborhoodPrices';
import ZoneDynamicsCard from '../../components/area-insights/ZoneDynamicsCard';
import AreaInsights from './AreaInsights';

interface PropertyLowerContentProps {
  property: Property;
  isOwner: boolean;
  showAds: boolean;
}

const delay = (ms: number) => ({ animationDelay: `${ms}ms` });

/** Below the map: the neighbourhood (desktop), rental terms, price history, area prices, similar listings, agencies and ads. */
const PropertyLowerContent: React.FC<PropertyLowerContentProps> = ({ property, isOwner, showAds }) => {
  const { t } = useTranslation('property');
  return (
    <main className="max-w-screen-xl mx-auto p-3 sm:p-4 md:p-6 lg:p-8 overflow-x-hidden">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6 lg:gap-8">
        <div className="lg:col-span-2 space-y-6 sm:space-y-8 lg:space-y-10 min-w-0">
          <div data-section="neighborhood" className="scroll-mt-24 hidden lg:block animate-slide-up" style={delay(130)}>
            <AreaInsights property={property} />
          </div>

          {property.listingType === 'rent' && (
            <div data-section="availability" className="scroll-mt-24 animate-slide-up space-y-6" style={delay(150)}>
              <RentalTermsSection property={property} />
              <RentalHistorySection property={property} isOwner={isOwner} />
              <RentalRulesByCountry country={property.country} />
            </div>
          )}

          <div data-section="price-history" className="scroll-mt-24 animate-slide-up" style={delay(380)}>
            <QueryErrorBoundary>
              <PropertyPriceHistory property={property} />
            </QueryErrorBoundary>
          </div>

          {/* Nearby homes for sale and sold, and the area's €/m² trend */}
          <div data-section="area-prices" className="scroll-mt-24 animate-slide-up" style={delay(420)}>
            <QueryErrorBoundary>
              <NeighborhoodPrices property={property} />
            </QueryErrorBoundary>
            <div className="mt-4 sm:mt-6">
              <QueryErrorBoundary>
                <ZoneDynamicsCard property={property} />
              </QueryErrorBoundary>
            </div>
          </div>

          {/* Similar listings: internal links for SEO */}
          <div data-section="similar" className="scroll-mt-24 mt-4 sm:mt-6 lg:mt-8 animate-slide-up" style={delay(450)}>
            <SimilarProperties property={property} maxItems={4} />
          </div>

          <div className="mt-4 sm:mt-6 lg:mt-8 animate-slide-up" style={delay(500)}>
            <h3 className="text-xl sm:text-2xl font-bold text-neutral-800 mb-3 sm:mb-4">{t('property:featuredAgencies')}</h3>
            <FeaturedAgencies />
          </div>
        </div>

        {/* Desktop: a skyscraper in the otherwise empty right column */}
        <div className="hidden lg:block lg:col-span-1 min-w-0">
          <div className="sticky top-24">
            {showAds && <AdSlot page="property-details" placement="sidebar" format="halfpage" />}
          </div>
        </div>

        {/* Phones and tablets: a separate horizontal slot, so the creative booked for it suits the shape */}
        <div className="lg:hidden">
          {showAds && <AdSlot page="property-details" placement="in-content" index={2} format="leaderboard" />}
        </div>
      </div>
    </main>
  );
};

export default PropertyLowerContent;
