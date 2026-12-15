import React from 'react';
import { useTranslation } from 'react-i18next';
import { optimizeImageUrl } from '@/config/mediaConfig';
import type { BusinessListing } from '@/src/shared/types/businessListing.types';
import { EyeIcon, PencilIcon } from '@/constants';
import { SoftIcon } from '@/src/shared/illustrations';
import { categoryGradient } from '../categoryStyle';

interface MyBusinessCardProps {
  listing: BusinessListing;
  onView: (listing: BusinessListing) => void;
  onEdit: (listing: BusinessListing) => void;
  onDelete: (listing: BusinessListing) => void;
  /** Unsaved edits to this business are kept on this device */
  hasDraft?: boolean;
}

/** One of the user's own listings: banner, status, stats, and view, edit and delete. */
const MyBusinessCard: React.FC<MyBusinessCardProps> = ({ listing, onView, onEdit, onDelete, hasDraft = false }) => {
  const { t } = useTranslation('businessDirectory');
  const gradient = categoryGradient(listing.category);
  const isIndividual = listing.listingType === 'individual';

  return (
    <div
      className="group bg-white rounded-2xl border border-neutral-200 shadow-sm hover:shadow-md transition-all overflow-hidden cursor-pointer"
      onClick={() => onView(listing)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => { if (e.key === 'Enter') onView(listing); }}
    >
      {/* Banner strip */}
      <div className={`h-20 sm:h-24 bg-gradient-to-r ${gradient} relative overflow-hidden`}>
        {listing.bannerUrl && (
          <img src={optimizeImageUrl(listing.bannerUrl, { width: 640 }) || listing.bannerUrl} alt="" className="w-full h-full object-cover" loading="lazy" decoding="async" />
        )}
        <div className="absolute inset-0 bg-black/10" />

        {/* Status badges */}
        <div className="absolute top-2 left-2 flex items-center gap-1.5">
          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold backdrop-blur-sm border ${
            listing.isActive
              ? 'bg-emerald-500/80 text-white border-emerald-400/30'
              : 'bg-neutral-500/80 text-white border-neutral-400/30'
          }`}>
            {listing.isActive ? t('status.active', 'Active') : t('status.inactive', 'Inactive')}
          </span>
          {hasDraft && (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-400/90 text-amber-950 backdrop-blur-sm border border-amber-300/40">
              {t('myBusinesses.drafts.unsavedChanges', 'Unsaved changes')}
            </span>
          )}
          {listing.isVerified && (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white/80 text-emerald-600 backdrop-blur-sm border border-white/30 flex items-center gap-0.5">
              <SoftIcon name="shield" className="w-4 h-4" />
              {t('verified')}
            </span>
          )}
        </div>

        {/* Type badge */}
        <div className="absolute top-2 right-2">
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white/80 backdrop-blur-sm border border-white/30 text-neutral-700 flex items-center gap-0.5">
            <SoftIcon name={isIndividual ? 'user' : 'store'} className="w-4 h-4" />
            {isIndividual ? t('types.individual') : t('types.business')}
          </span>
        </div>

        {/* Logo - overlapping banner */}
        <div className={`absolute -bottom-5 left-4 w-12 h-12 sm:w-14 sm:h-14 rounded-xl overflow-hidden border-[3px] border-white shadow-lg bg-gradient-to-br ${gradient}`}>
          {listing.logoUrl ? (
            <img src={optimizeImageUrl(listing.logoUrl, { width: 240 }) || listing.logoUrl} alt={listing.name} className="w-full h-full object-cover" loading="lazy" decoding="async" />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <span className="text-lg sm:text-xl font-bold text-white">{listing.name.charAt(0).toUpperCase()}</span>
            </div>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="pt-7 sm:pt-8 px-4 pb-4">
        {/* Name + category */}
        <h3 className="font-bold text-neutral-900 text-base sm:text-lg truncate mb-1">{listing.name}</h3>
        <div className="flex items-center gap-2 text-xs text-neutral-500 mb-3">
          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-primary/5 text-primary rounded-full font-medium border border-primary/10">
            {t(`categories.${listing.category}`)}
          </span>
        </div>

        {/* Location */}
        <div className="flex items-center gap-1.5 text-xs text-neutral-500 mb-3">
          <SoftIcon name="pin" className="w-4 h-4 flex-shrink-0" />
          <span className="truncate">{listing.city}, {listing.country}</span>
        </div>

        {/* Stats row */}
        <div className="flex items-center gap-3 text-xs text-neutral-400 mb-3">
          <span className="flex items-center gap-1">
            <SoftIcon name="eye" className="w-4 h-4" />
            {listing.views} {t('detail.stats.views')}
          </span>
          <span className="flex items-center gap-1">
            <SoftIcon name="store" className="w-4 h-4" />
            {listing.services.length} {t('detail.stats.services')}
          </span>
        </div>

        {/* Action buttons */}
        <div className="flex items-center gap-2 pt-3 border-t border-neutral-100">
          <button
            onClick={(e) => { e.stopPropagation(); onView(listing); }}
            className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 bg-primary/5 hover:bg-primary/10 text-primary text-xs font-semibold rounded-xl transition-colors border border-primary/10"
          >
            <EyeIcon className="w-3.5 h-3.5" />
            {t('myBusinesses.view', 'View')}
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); onEdit(listing); }}
            className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 bg-neutral-50 hover:bg-neutral-100 text-neutral-700 text-xs font-semibold rounded-xl transition-colors border border-neutral-200"
          >
            <PencilIcon className="w-3.5 h-3.5" />
            {hasDraft ? t('myBusinesses.drafts.continueEditing', 'Continue editing') : t('myBusinesses.edit', 'Edit')}
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); onDelete(listing); }}
            className="flex items-center justify-center p-2 text-neutral-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-colors border border-transparent hover:border-red-100"
            title={t('myBusinesses.delete', 'Delete')}
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
};

export default MyBusinessCard;
