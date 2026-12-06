import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Property } from '@/src/shared/types';
import SellerAvatar from '@/shared/components/property/SellerAvatar';
import { getSellerDisplayName, getSellerRoleLabel } from '@/src/shared/utils/seller';
import type { SellerPreview } from './useSellerPreview';

interface StickyContactBarProps {
  property: Property;
  seller: SellerPreview;
  onSchedule: () => void;
}

/**
 * The phone's bottom bar for visitors: the seller (tap for the profile, hold for their
 * other listings), Call and Schedule Tour.
 */
const StickyContactBar: React.FC<StickyContactBarProps> = ({ property, seller, onSchedule }) => {
  const { t } = useTranslation('property');
  const labels = { agent: t('property:seller.agent', 'Agent'), private: t('property:seller.private', 'Private Seller') };
  const canVisit = !!property.visitAvailability?.enabled;

  return (
    <div
      data-thumb-rail-bottom-edge
      className="lg:hidden fixed bottom-0 left-0 right-0 md:left-(--sidebar-rail-w) z-30 bg-white/95 backdrop-blur-md border-t border-neutral-200 shadow-[0_-4px_24px_rgba(0,0,0,0.10)] px-3 py-2.5 flex items-center gap-2.5"
      style={{ paddingBottom: 'calc(0.625rem + env(safe-area-inset-bottom, 0px))' }}
    >
      <button
        type="button"
        onClick={seller.click}
        onPointerDown={seller.pressStart}
        onPointerUp={seller.pressEnd}
        onPointerLeave={seller.pressEnd}
        onPointerCancel={seller.pressEnd}
        onContextMenu={(e) => { if (seller.isAgent) e.preventDefault(); }}
        disabled={!seller.isAgent}
        aria-label={seller.isAgent ? t('property:seller.viewProfile', 'View Profile') : undefined}
        className="min-w-0 flex-1 flex items-center gap-2.5 text-left select-none disabled:cursor-default"
        style={{ WebkitTouchCallout: 'none' }}
      >
        <div className="relative flex-shrink-0">
          <span className="absolute inset-0 rounded-full avatar-ring-pulse" />
          <SellerAvatar seller={property.seller} seed={property.sellerId} size={44} className="ring-2 ring-white shadow-md" />
          <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-white shadow-sm" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-sm text-neutral-900 truncate leading-tight">{getSellerDisplayName(property.seller, labels).name}</p>
          <p className="text-xs text-neutral-500 leading-tight">{getSellerRoleLabel(property.seller, labels)}</p>
        </div>
      </button>

      {property.seller?.phone ? (
        <a
          href={`tel:${property.seller.phone}`}
          className="flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl border-2 border-green-500 text-green-600 font-semibold text-sm hover:bg-green-50 active:bg-green-100 transition-colors flex-shrink-0"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
          </svg>
          {t('property:actions.call', 'Call')}
        </a>
      ) : null}

      <button
        onClick={() => canVisit && onSchedule()}
        disabled={!canVisit}
        className={`flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl font-semibold text-sm transition-all shadow-md flex-shrink-0 ${canVisit ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white hover:from-amber-600 hover:to-orange-600 active:from-amber-700 active:to-orange-700' : 'bg-neutral-200 text-neutral-400 cursor-not-allowed shadow-none'}`}
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
        {t('property:actions.scheduleVisit', 'Schedule Tour')}
      </button>
    </div>
  );
};

export default StickyContactBar;
