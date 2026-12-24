import React from 'react';
import type { Property } from '@/src/shared/types';
import { PropertyInfo, PropertyContact } from '@/src/features/property-details/presentation/components/listing';
import { OriginalListingLink, originalListingUrl } from '@/src/features/properties';
import { ListingEventBanner } from '@/src/features/listing-events';
import { ListingResidenceBadge } from '@/src/features/developments';
import AreaInsights from './AreaInsights';

interface PropertyMainContentProps {
  property: Property;
  isCreatingConversation: boolean;
  onContactSeller: () => void;
  onOpenFloorPlan: () => void;
}

const delay = (ms: number) => ({ animationDelay: `${ms}ms` });

/**
 * Above the map: the description and contact card. Phones get the description, the
 * neighbourhood and the contact card in one column; desktops put the contact card beside
 * the description and the neighbourhood below the map.
 */
const PropertyMainContent: React.FC<PropertyMainContentProps> = ({ property, isCreatingConversation, onContactSeller, onOpenFloorPlan }) => (
  <main className="max-w-screen-xl mx-auto p-3 sm:p-4 md:p-6 lg:p-8 overflow-x-hidden">
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6 lg:gap-8">
      <div className="lg:col-span-2 space-y-6 sm:space-y-8 lg:space-y-10 min-w-0">
        {/* Attribution for a listing imported from another site */}
        {originalListingUrl(property.sourceUrl) && (
          <div className="px-4 lg:px-0 animate-slide-up" style={delay(40)}>
            <OriginalListingLink sourceUrl={property.sourceUrl} />
          </div>
        )}

        {/* "Part of <residence>": links to the apartment in the residence explorer */}
        <ListingResidenceBadge listingId={property.id} className="mx-4 lg:mx-0" />

        {/* Open house / auction with a countdown — nothing when there is neither */}
        <ListingEventBanner property={property} />

        <div data-section="details" className="scroll-mt-24 lg:hidden animate-slide-up" style={delay(50)}>
          <PropertyInfo property={property} onOpenFloorPlan={onOpenFloorPlan} />
        </div>

        <div data-section="neighborhood" className="scroll-mt-24 lg:hidden animate-slide-up" style={delay(62)}>
          <AreaInsights property={property} />
        </div>

        <div className="lg:hidden animate-slide-up" style={delay(75)}>
          <PropertyContact property={property} isCreatingConversation={isCreatingConversation} onContactSeller={onContactSeller} />
        </div>

        {/* Tours (360°, video, TikTok, Instagram) play in the gallery, not down here. */}
        <div data-section="details" className="scroll-mt-24 hidden lg:block animate-slide-up" style={delay(100)}>
          <PropertyInfo property={property} onOpenFloorPlan={onOpenFloorPlan} />
        </div>
      </div>

      <div className="hidden lg:block lg:col-span-1 min-w-0 animate-slide-up" style={delay(150)}>
        <PropertyContact property={property} isCreatingConversation={isCreatingConversation} onContactSeller={onContactSeller} />
      </div>
    </div>
  </main>
);

export default PropertyMainContent;
