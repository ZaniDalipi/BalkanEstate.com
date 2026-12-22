import React from 'react';
import { Property } from '@/types';
import { useRelatedListings } from '@/src/features/properties/hooks';
import { mostSimilar, otherActive } from '@/src/features/properties/utils/similarListings';
import ListingCardsSkeleton from './ListingCardsSkeleton';
import PropertyCard from '@/src/features/property-details/components/PropertyCard';
import { useTranslation } from 'react-i18next';

interface SimilarPropertiesProps {
  property: Property;
  maxItems?: number;
}

const SimilarProperties: React.FC<SimilarPropertiesProps> = ({ property, maxItems = 4 }) => {
  const { t } = useTranslation(['property']);
  const agencyId = property.seller?.type === 'agent' ? property.seller.agencyId : undefined;

  const agency = useRelatedListings(agencyId ? { agencyId } : null);
  const agencyProperties = otherActive(property.id, agency.listings, maxItems);
  const showsAgency = agencyProperties.length > 0;

  // Similar homes stand in when the agency has nothing else listed.
  const similar = useRelatedListings(agency.isLoading || showsAgency ? null : {
    city: property.city,
    country: property.country,
    propertyType: property.propertyType,
    listingType: property.listingType === 'rent' ? 'rent' : 'sale',
  });
  const displayProperties = showsAgency ? agencyProperties : mostSimilar(property, similar.listings, maxItems);

  if (agency.isLoading || similar.isLoading) return <ListingCardsSkeleton />;
  if (displayProperties.length === 0) return null;

  const isRental = property.listingType === 'rent';
  const agencyName = property.seller?.agencyName;

  const heading = showsAgency
    ? t('property:similarProperties.agencyTitle', 'More from {{agency}}', { agency: agencyName || 'this agency' })
    : isRental
      ? t('property:similarProperties.titleRent', 'Similar Rentals in {{city}}', { city: property.city })
      : t('property:similarProperties.title', 'Similar Properties in {{city}}', { city: property.city });

  const subtitle = showsAgency
    ? t('property:similarProperties.agencySubtitle', 'Other listings from {{agency}}', { agency: agencyName || 'this agency' })
    : t('property:similarProperties.subtitle', 'Browse more {{type}} for {{action}} in {{city}}, {{country}}', {
        type: property.propertyType || 'properties',
        action: isRental ? 'rent' : 'sale',
        city: property.city,
        country: property.country,
      });

  return (
    <section aria-label={showsAgency ? 'Agency listings' : 'Similar properties'}>
      <h2 className="text-xl sm:text-2xl font-bold text-neutral-800 mb-3 sm:mb-4">
        {heading}
      </h2>
      <p className="text-sm text-neutral-500 mb-4">
        {subtitle}
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {displayProperties.map(p => (
          <PropertyCard key={p.id} property={p} />
        ))}
      </div>
    </section>
  );
};

export default SimilarProperties;
