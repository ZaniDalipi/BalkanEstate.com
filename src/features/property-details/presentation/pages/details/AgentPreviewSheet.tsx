import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Property } from '@/src/shared/types';
import { XMarkIcon } from '@/constants';
import { SoftIcon } from '@/src/shared/illustrations';
import SellerAvatar from '@/shared/components/property/SellerAvatar';
import { getSellerDisplayName } from '@/src/shared/utils/seller';
import { formatPrice } from '@/utils/currency';
import { optimizeImageUrl } from '@/config/mediaConfig';
import { generatePropertySlug } from '@/utils/slug';
import { paths } from '@/src/app/router/paths';
import { navigate } from '@/src/app/router/navigation';
import type { SellerPreview } from './useSellerPreview';

/** The long-press peek at the agent's other active listings, above the contact bar. */
const AgentPreviewSheet: React.FC<{ property: Property; seller: SellerPreview }> = ({ property, seller }) => {
  const { t } = useTranslation(['property', 'common']);
  const labels = { agent: t('property:seller.agent', 'Agent'), private: t('property:seller.private', 'Private Seller') };
  const openListing = (p: Property) => {
    seller.close();
    navigate(paths.property(generatePropertySlug(p)), { state: { property: p } });
  };

  return (
    <>
      <div className="lg:hidden fixed inset-0 z-40 bg-black/20 animate-backdrop-in" onClick={seller.close} />
      <div
        className="lg:hidden fixed left-3 right-3 z-50 bg-white rounded-2xl shadow-2xl border border-neutral-100 overflow-hidden animate-pop-in origin-bottom"
        style={{ bottom: 'calc(4.75rem + env(safe-area-inset-bottom, 0px))' }}
      >
        <div className="flex items-center gap-3 p-3.5 bg-gradient-to-r from-blue-50 to-indigo-50 border-b border-neutral-100">
          <SellerAvatar seller={property.seller} seed={property.sellerId} size={36} className="ring-2 ring-white shadow-sm flex-shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="font-bold text-sm text-neutral-900 truncate leading-tight">{getSellerDisplayName(property.seller, labels).name}</p>
            <p className="text-xs text-neutral-500 leading-tight">{t('property:seller.moreFromAgent', 'More listings from this agent')} <SoftIcon name="sparkles" className="inline-block w-4 h-4 align-[-3px]" /></p>
          </div>
          <button
            type="button"
            onClick={seller.close}
            aria-label={t('common:actions.close', 'Close')}
            className="p-1.5 rounded-full text-neutral-400 hover:text-neutral-600 hover:bg-white/70 transition-colors flex-shrink-0"
          >
            <XMarkIcon className="w-4 h-4" />
          </button>
        </div>

        {seller.others.length > 0 ? (
          <div className="flex gap-3 overflow-x-auto p-3 snap-x snap-mandatory">
            {seller.others.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => openListing(p)}
                className="flex-shrink-0 w-32 snap-start text-left rounded-xl border border-neutral-100 hover:border-blue-300 hover:shadow-md transition-all overflow-hidden bg-white"
              >
                <div className="w-32 h-20 bg-neutral-100 flex items-center justify-center overflow-hidden">
                  {p.images?.[0]?.url ? (
                    <img src={optimizeImageUrl(p.images[0].url, { width: 160, quality: 'auto', crop: 'fill' })} alt={p.title} loading="lazy" className="w-full h-full object-cover" />
                  ) : (
                    <SoftIcon name="home" className="w-8 h-8 opacity-60" />
                  )}
                </div>
                <div className="p-2">
                  <p className="text-xs font-bold text-neutral-900 truncate">{formatPrice(p.price, p.country)}</p>
                  <p className="text-[11px] text-neutral-500 truncate">{p.title}</p>
                </div>
              </button>
            ))}
          </div>
        ) : (
          <p className="text-sm text-neutral-500 py-6 px-4 text-center">{t('property:seller.noOtherListings', 'No other active listings right now')}</p>
        )}

        <button
          type="button"
          onClick={() => { seller.close(); seller.openProfile(); }}
          className="w-full flex items-center justify-center gap-1.5 py-3 text-sm font-semibold text-blue-600 hover:bg-blue-50 border-t border-neutral-100 transition-colors"
        >
          {t('property:seller.viewFullProfile', 'View full profile')} →
        </button>
      </div>
    </>
  );
};

export default AgentPreviewSheet;
