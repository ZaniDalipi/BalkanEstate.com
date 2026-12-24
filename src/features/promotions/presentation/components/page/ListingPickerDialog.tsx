import React, { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import type { Property } from '@/src/shared/types';
import { optimizeImageUrl } from '@/src/infrastructure/media/mediaConfig';
import { formatPrice } from '@/src/shared/utils/currency';
import { useEscapeLayer } from '@/src/shared/hooks/useEscapeLayer';
import { TIER_CONFIG } from '../card/cardStyles';

const HouseIcon = () => (
  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-4 0h4" />
  </svg>
);

const ListingRow: React.FC<{ property: Property; onPick: () => void }> = ({ property, onPick }) => (
  <button
    onClick={onPick}
    className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-primary/5 border border-transparent hover:border-primary/20 transition-all text-left group"
  >
    <div className="w-16 h-16 rounded-lg overflow-hidden flex-shrink-0 bg-neutral-100">
      {property.imageUrl ? (
        <img src={optimizeImageUrl(property.imageUrl, { width: 128 }) || property.imageUrl} alt={property.title || property.address} className="w-full h-full object-cover" />
      ) : (
        <div className="w-full h-full flex items-center justify-center text-neutral-400"><HouseIcon /></div>
      )}
    </div>
    <div className="flex-1 min-w-0">
      <p className="font-semibold text-neutral-800 truncate group-hover:text-primary transition-colors">{property.title || property.address}</p>
      <p className="text-sm text-neutral-500 truncate">{property.city}, {property.country}</p>
      <p className="text-sm font-bold text-primary">{formatPrice(property.price, property.country)}</p>
    </div>
    {property.promotionTier && (
      <span className="text-xs px-2 py-1 rounded-full bg-amber-100 text-amber-700 flex-shrink-0">
        {TIER_CONFIG[property.promotionTier]?.icon} {property.promotionTier}
      </span>
    )}
    <svg className="w-5 h-5 text-neutral-300 group-hover:text-primary flex-shrink-0 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
    </svg>
  </button>
);

/** Pick one of the owner's active listings to promote. */
const ListingPickerDialog: React.FC<{ listings: Property[]; isLoading: boolean; onPick: (p: Property) => void; onClose: () => void }> = ({ listings, isLoading, onPick, onClose }) => {
  const { t } = useTranslation(['account']);
  const layerRef = useRef<HTMLDivElement>(null);
  useEscapeLayer(layerRef, onClose);

  return (
    <div ref={layerRef} className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-lg w-full max-w-lg mx-4 max-h-[80vh] flex flex-col" role="dialog" aria-modal="true" aria-label={t('account:promotions.promoteButton')}>
        <div className="flex items-center justify-between p-5 border-b border-neutral-200">
          <h3 className="text-lg font-bold text-neutral-800">{t('account:promotions.promoteButton')}</h3>
          <button onClick={onClose} aria-label={t('common:close', 'Close')} className="p-2 rounded-full hover:bg-neutral-100 transition-colors">
            <svg className="w-5 h-5 text-neutral-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div className="overflow-y-auto flex-1 p-4">
          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex gap-3 p-3 rounded-xl ">
                  <div className="w-16 h-16 bg-neutral-200 rounded-lg flex-shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-neutral-200 rounded w-3/4" />
                    <div className="h-3 bg-neutral-200 rounded w-1/2" />
                  </div>
                </div>
              ))}
            </div>
          ) : listings.length === 0 ? (
            <div className="text-center py-8 text-neutral-500"><p>{t('account:listings.noListings', 'You don\'t have any listings yet.')}</p></div>
          ) : (
            <div className="space-y-2">
              {listings.filter((p) => p.status === 'active').map((p) => <ListingRow key={p.id} property={p} onPick={() => onPick(p)} />)}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ListingPickerDialog;
