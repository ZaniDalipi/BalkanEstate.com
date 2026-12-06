import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Property } from '@/src/shared/types';
import { SoftIcon } from '@/src/shared/illustrations';
import { typeHasAttribute } from '@/shared/property/typeAttributes';
import SellerAvatar from '@/shared/components/property/SellerAvatar';
import HighlightedPrice from './HighlightedPrice';

interface Props {
  property: Property;
  propertyTypeLabel: string;
  onCardClick: (e?: React.MouseEvent) => void;
}

/** The card's text side: price, title, location, stats, excerpt, seller and "view details". */
const HighlightedCardBody: React.FC<Props> = ({ property, propertyTypeLabel, onCardClick }) => {
  const { t } = useTranslation(['property', 'common']);
  return (
    <div className="flex-1 p-4 md:p-5 flex flex-col min-w-0">
      <HighlightedPrice property={property} propertyTypeLabel={propertyTypeLabel} />

      {/* Title */}
      {property.title && (
        <h3 className="text-sm md:text-base font-bold text-neutral-900 mb-1 line-clamp-1 group-hover:text-primary transition-colors">
          {property.title}
        </h3>
      )}

      {/* Location */}
      <div className="flex items-center gap-1.5 mb-2.5 text-neutral-600">
        <SoftIcon name="pin" className="w-5 h-5 flex-shrink-0" />
        <span className="text-xs truncate">{property.address}</span>
      </div>

      {/* Property Stats. A garage has no bedrooms and a shop no living
          rooms, so each stat is shown only where the type carries it —
          "not land" let both through as blanks. */}
      <div className="flex items-center gap-4 mb-2.5 text-neutral-600">
        {typeHasAttribute(property.propertyType, 'beds') && (
          <div className="flex items-center gap-1">
            <SoftIcon name="bed" className="w-5 h-5" />
            <span className="text-sm font-semibold">{property.beds ?? 0}</span>
          </div>
        )}
        {typeHasAttribute(property.propertyType, 'baths') && (
          <div className="flex items-center gap-1">
            <SoftIcon name="bath" className="w-5 h-5" />
            <span className="text-sm font-semibold">{property.baths ?? 0}</span>
          </div>
        )}
        {typeHasAttribute(property.propertyType, 'livingRooms') && (
          <div className="flex items-center gap-1">
            <SoftIcon name="sofa" className="w-5 h-5" />
            <span className="text-sm font-semibold">{property.livingRooms ?? 0}</span>
          </div>
        )}
        {/* `sqft` is already backfilled from the type's own breakdown
            (gross/net, land/building, open-plan) — see `resolveTotalArea`
            — so a zero here means the listing genuinely has no area on
            file anywhere, and the stat is dropped rather than shown as a
            measurement nobody gave. */}
        {property.sqft > 0 && (
          <div className="flex items-center gap-1">
            <SoftIcon name="area" className="w-5 h-5" />
            <span className="text-sm font-bold text-primary">{property.sqft} {t('common:sqm')}</span>
          </div>
        )}
      </div>

      {/* Description excerpt */}
      {property.description && (
        <p className="text-xs text-neutral-500 line-clamp-2 mb-2.5 flex-grow">
          {property.description}
        </p>
      )}

      {/* Seller Info & View Details */}
      <div className="pt-2.5 border-t border-neutral-100 flex items-center justify-between mt-auto">
        <div className="flex items-center gap-2 min-w-0">
          <SellerAvatar
            seller={property.seller}
            seed={property.sellerId}
            size={28}
            className="border-2 border-white shadow-sm"
          />
          <div className="min-w-0">
            <p className="text-xs font-semibold text-neutral-800 truncate">{property.seller.name}</p>
            <span className={`inline-flex items-center text-[10px] font-medium px-1.5 py-[1px] rounded-full ${
              property.seller.type === 'agent'
                ? 'bg-blue-50 text-blue-600'
                : 'bg-neutral-50 text-neutral-500'
            }`}>
              {property.seller.type === 'agent' ? t('property:seller.agent') : t('property:seller.private')}
            </span>
          </div>
        </div>

        {/* iOS-style View Details Button */}
        <button
          onClick={onCardClick}
          className="bg-primary hover:bg-primary-dark text-white text-[13px] font-medium px-4 py-[7px] rounded-full transition-all active:scale-[0.97] flex-shrink-0"
        >
          {t('property:actions.viewDetails')}
        </button>
      </div>
    </div>
  );
};

export default HighlightedCardBody;
