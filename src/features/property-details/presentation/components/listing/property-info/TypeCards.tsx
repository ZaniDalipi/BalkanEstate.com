import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Property } from '@/src/shared/types/models';
import { SpecIllustration, SoftIcon, NavPicture, ListingTypePicture } from '@/src/shared/illustrations';
import { humanisePropertyType, PROPERTY_TYPE_ILLUSTRATIONS } from '../../../../domain/listingFacts';

/**
 * The property type card (luxury villas carry the gold villa mark) and the
 * sale / rent card. `map.propertyTypes` is the app's one translated list of
 * type names, so the card never falls back to a raw slug.
 */
export const TypeCards: React.FC<{ property: Property }> = ({ property }) => {
  const { t } = useTranslation(['property', 'agents']);
  const isLuxuryVilla = property.propertyType === 'luxury-villa';
  const isRent = property.listingType === 'rent';

  return (
    <div className="mt-4 flex flex-wrap items-stretch gap-3">
      <div className={`group relative flex items-center gap-3 px-4 py-3 rounded-2xl bg-gradient-to-br transition-all duration-300 cursor-default overflow-hidden ${
        isLuxuryVilla
          ? 'bg-amber-500/[0.10] border border-amber-400/30 hover:border-amber-400/60 hover:shadow-lg  '
          : 'bg-primary/[0.07] border border-primary/15 hover:border-primary/30 hover:shadow-lg  '
      }`}>
        <div className="absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-1000 bg-gradient-to-r from-transparent via-white/20 to-transparent pointer-events-none" />
        {PROPERTY_TYPE_ILLUSTRATIONS[property.propertyType] ? (
          <SpecIllustration
            name={PROPERTY_TYPE_ILLUSTRATIONS[property.propertyType]}
            className="relative w-14 h-12 -my-1 transition-transform"
          />
        ) : (
          isLuxuryVilla
            ? <NavPicture name="villas" className="relative w-14 h-12 -my-1 transition-transform" />
            : <SoftIcon name="cube" className="relative w-12 h-12 -my-1 transition-transform" />
        )}
        <div className="relative">
          <span className={`block text-[10px] sm:text-xs font-medium uppercase tracking-wider leading-none ${
            isLuxuryVilla ? 'text-amber-700/70' : 'text-primary/60'
          }`}>
            {t('details.propertyType', 'Property Type')}
          </span>
          <span className="block text-sm sm:text-base font-bold text-neutral-900 capitalize mt-0.5">
            {t(`map.propertyTypes.${property.propertyType}`, humanisePropertyType(property.propertyType))}
          </span>
        </div>
      </div>

      {property.listingType && (
        <div className={`relative flex items-center gap-3 px-4 py-3 rounded-2xl border transition-all duration-300 cursor-default overflow-hidden ${
          isRent
            ? 'bg-blue-50/80 border-blue-200/50 hover:border-blue-300/70 hover:shadow-lg  '
            : 'bg-emerald-50/80 border-emerald-200/50 hover:border-emerald-300/70 hover:shadow-lg  '
        }`}>
          <div className={`flex items-center justify-center w-10 h-10 rounded-xl ${isRent ? 'bg-blue-100/80' : 'bg-emerald-100/80'}`}>
            <ListingTypePicture type={isRent ? 'rent' : 'sale'} className="w-8 h-8" />
          </div>
          <div>
            <span className={`block text-[10px] sm:text-xs font-medium uppercase tracking-wider leading-none ${
              isRent ? 'text-blue-500/70' : 'text-emerald-500/70'
            }`}>
              {t('details.listingType', 'Listing')}
            </span>
            <span className={`block text-sm sm:text-base font-bold mt-0.5 ${isRent ? 'text-blue-700' : 'text-emerald-700'}`}>
              {isRent ? t('details.forRent', 'For Rent') : t('details.forSale', 'For Sale')}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
