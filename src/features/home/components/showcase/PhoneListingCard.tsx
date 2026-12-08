import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Property } from '@/types';
import { optimizeImageUrl } from '@/config/mediaConfig';

const formatPrice = (price: number, currency?: string) => `${currency === 'USD' ? '$' : '€'}${price.toLocaleString()}`;

/** A listing as the BalkanEstateAI app shows it: the photo with its price, then the title, place and rooms. */
export const PhoneListingCard: React.FC<{ property: Property; onOpen: () => void }> = ({ property, onOpen }) => {
  const { t } = useTranslation(['home']);
  const negotiable = (property as Property & { isNegotiable?: boolean }).isNegotiable || !property.price;
  return (
    <button type="button" onClick={onOpen} className="w-full overflow-hidden rounded-xl border border-slate-200/70 bg-white text-left shadow-[0_1px_2px_rgba(15,23,42,0.05)] transition-transform active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-primary motion-reduce:transition-none">
      <span className="relative block aspect-[16/10] bg-slate-100">
        <img src={optimizeImageUrl(property.imageUrl, { width: 320 })} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />
        <span className="absolute left-1.5 top-1.5 rounded-md bg-primary px-1.5 py-0.5 text-[6px] font-bold uppercase tracking-wide text-white">
          {property.listingType === 'rent' ? t('home:featured.forRent', 'For Rent') : t('home:featured.forSale', 'For Sale')}
        </span>
        <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 to-transparent px-2 pb-1 pt-4 text-[10px] font-bold text-white">
          {negotiable ? t('home:featured.byNegotiation', 'By Negotiation') : formatPrice(property.price, property.currency)}
          {!negotiable && property.listingType === 'rent' && <span className="text-[7px] font-medium text-white/80">{t('home:featured.perMonth', '/mo')}</span>}
        </span>
      </span>
      <span className="block px-2 pb-1.5 pt-1">
        <span className="block truncate text-[8px] font-semibold text-slate-900">{property.title || property.address}</span>
        <span className="block truncate text-[7px] text-slate-500">{[property.city, property.country].filter(Boolean).join(', ')}</span>
        {property.propertyType !== 'land' && (
          <span className="mt-0.5 block text-[7px] text-slate-600">
            {property.beds ?? 0} {t('home:featured.bedsLabel', 'Beds')} · {property.baths ?? 0} {t('home:featured.bathsLabel', 'Baths')}
          </span>
        )}
      </span>
    </button>
  );
};
