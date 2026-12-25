import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Property } from '@/src/shared/types/models';
import { ListingTypePicture, SoftIcon } from '@/src/shared/illustrations';

interface Props { property: Property; currentIndex: number; imageCount: number }

/**
 * The listing over its photos: on a phone a small type | sale/rent badge;
 * from `sm` a dark gradient on the right with the title, place, key specs,
 * price and which photo of how many is showing.
 */
export const GalleryInfoOverlay: React.FC<Props> = ({ property, currentIndex, imageCount }) => {
  const { t } = useTranslation(['property', 'rental']);
  return (
    <>
      <div className="sm:hidden absolute bottom-3 right-3 z-[3] flex items-center gap-1.5 bg-black/70 backdrop-blur-sm text-white text-xs font-semibold px-3 py-1.5 rounded-full pointer-events-none">
        {property.propertyType && (
          <>
            <SoftIcon name="home" className="w-4 h-4 flex-shrink-0" />
            <span className="capitalize">{t(`property:propertyTypes.${property.propertyType}`, property.propertyType)}</span>
            <span className="opacity-50">|</span>
          </>
        )}
        <span className={property.listingType === 'rent' ? 'text-blue-300' : 'text-emerald-400'}>
          <ListingTypePicture type={property.listingType === 'rent' ? 'rent' : 'sale'} className="inline-block w-3.5 h-3.5 mr-0.5 align-[-2px]" />
          {property.listingType === 'rent' ? t('property:gallery.forRent', 'Rent') : t('property:gallery.forSale', 'Sale')}
        </span>
      </div>

      <div
        className="hidden sm:flex absolute inset-0 z-[2] pointer-events-none items-center justify-end"
        style={{ background: 'linear-gradient(to left, rgba(5,15,50,0.92) 0%, rgba(5,15,50,0.78) 22%, rgba(5,15,50,0.45) 48%, rgba(5,15,50,0.08) 68%, transparent 84%)' }}
      >
        <div className="w-[38%] sm:w-[34%] pr-6 sm:pr-10 pl-10 sm:pl-8 py-6">
          {(property.title || property.address) && (
            <h2 className="text-white font-bold text-xl sm:text-2xl lg:text-3xl leading-tight mb-2 drop-shadow-md">
              {property.title || property.address}
            </h2>
          )}
          {(property.city || property.country) && (
            <div className="flex items-center gap-1.5 text-white/80 text-sm mb-3">
              <SoftIcon name="pin" className="w-5 h-5 flex-shrink-0" />
              <span>{[property.city, property.country].filter(Boolean).join(', ')}</span>
            </div>
          )}
          <div className="flex items-center gap-1.5 flex-wrap mb-3">
            {property.propertyType && (
              <span className="flex items-center gap-1 bg-white/15 backdrop-blur-sm border border-white/20 text-white text-xs font-semibold px-2.5 py-1 rounded-full capitalize">
                <SoftIcon name="home" className="w-4 h-4" />
                {t(`property:propertyTypes.${property.propertyType}`, property.propertyType)}
              </span>
            )}
            {property.beds ? (
              <span className="bg-white/15 backdrop-blur-sm border border-white/20 text-white text-xs font-semibold px-2.5 py-1 rounded-full">
                {property.beds} {t('property:specs.beds', 'Beds')}
              </span>
            ) : null}
            {property.baths ? (
              <span className="bg-white/15 backdrop-blur-sm border border-white/20 text-white text-xs font-semibold px-2.5 py-1 rounded-full">
                {property.baths} {t('property:specs.baths', 'Baths')}
              </span>
            ) : null}
            {property.sqft ? (
              <span className="bg-white/15 backdrop-blur-sm border border-white/20 text-white text-xs font-semibold px-2.5 py-1 rounded-full">
                {property.sqft} m²
              </span>
            ) : null}
          </div>
          {property.price ? (
            <div className="flex items-center gap-3 mb-2">
              <span className="text-white font-bold text-2xl sm:text-3xl drop-shadow-md">
                € {property.price.toLocaleString()}{property.listingType === 'rent' ? (property.rentPeriod === 'weekly' ? t('rental:perWeek', '/wk') : property.rentPeriod === 'daily' ? t('rental:perDay', '/day') : t('property:seo.perMonth', '/mo')) : ''}
              </span>
              <span className={`text-xs font-bold px-3 py-1 rounded-full flex-shrink-0 ${
                property.listingType === 'rent' ? 'bg-blue-500 text-white' : 'bg-emerald-500 text-white'
              }`}>
                <ListingTypePicture type={property.listingType === 'rent' ? 'rent' : 'sale'} className="inline-block w-4 h-4 mr-1 align-[-3px]" />
                {property.listingType === 'rent' ? t('property:gallery.forRentLong', 'For Rent') : t('property:gallery.forSaleLong', 'For Sale')}
              </span>
            </div>
          ) : null}
          {imageCount > 1 && (
            <div className="text-white/60 text-sm font-medium" role="status" aria-live="polite">
              {currentIndex + 1} / {imageCount}
            </div>
          )}
        </div>
      </div>
    </>
  );
};
