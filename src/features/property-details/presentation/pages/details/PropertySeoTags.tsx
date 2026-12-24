import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Property } from '@/src/shared/types';
import { SEO } from '@/src/shared/components/seo';
import { propertySeoText } from '../../../domain/propertySeo';
import type { Message } from '../../../domain/message';

interface PropertySeoTagsProps {
  property: Property;
  slug: string;
  images: string[];
}

/** The listing's meta tags and product data (with the video tour, when there is one). */
const PropertySeoTags: React.FC<PropertySeoTagsProps> = ({ property, slug, images }) => {
  const { t } = useTranslation('property');
  const isRental = property.listingType === 'rent';
  const seo = propertySeoText(property, {
    listingAction: isRental ? t('property:seo.forRent', 'Rent') : t('property:seo.forSale', 'Sale'),
    perMonth: t('property:seo.perMonth', '/mo'),
  });
  const text = (m: string | Message) => (typeof m === 'string' ? m : String(t(m.key, m.values)));

  return (
    <SEO
      title={text(seo.title)}
      description={text(seo.description) + seo.descriptionSuffix}
      canonical={`${window.location.origin}/property/${slug}`}
      image={images[0] || property.imageUrl}
      type="product"
      noindex={seo.noindex}
      property={{
        price: property.price,
        originalPrice: property.originalPrice,
        currency: 'EUR',
        bedrooms: property.beds,
        bathrooms: property.baths,
        sqft: property.sqft,
        address: property.address,
        city: property.city,
        country: property.country,
        propertyType: property.propertyType,
        images,
        latitude: property.lat,
        longitude: property.lng,
        datePosted: property.createdAt,
        dateModified: property.lastRenewed || property.createdAt,
        videoUrl: property.videoUrl || property.generatedVideoUrl,
        virtualTour360Url: property.virtualTour360Url,
        listingType: property.listingType,
      }}
    />
  );
};

export default PropertySeoTags;
