import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Property } from '@/src/shared/types';
import { formatPrice } from '@/src/shared/utils/currency';
import { optimizeImageUrl } from '@/src/infrastructure/media/mediaConfig';
import { SoftIcon } from '@/src/shared/illustrations';
import { TIER_CONFIG, progressBar } from './cardStyles';
import CountdownTimer from './CountdownTimer';

/** Tier badge, and the urgent badge or the button that adds it. */
export const CardHeader: React.FC<{ tier: string; urgent: boolean; canAddUrgent: boolean; isAddingUrgent: boolean; onAddUrgent: () => void }> = ({
  tier, urgent, canAddUrgent, isAddingUrgent, onAddUrgent,
}) => {
  const { t } = useTranslation('seller');
  const known = TIER_CONFIG[tier] ? tier : 'standard';
  const config = TIER_CONFIG[known];
  return (
    <div className="flex items-start justify-between mb-3">
      <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full ${config.bg} ${config.color} text-sm font-semibold`}>
        <SoftIcon name={config.icon} className="w-5 h-5" />
        <span>{t(`seller:promotionCard.tiers.${known}`, config.label)}</span>
      </div>
      <div className="flex items-center gap-2">
        {urgent ? (
          <span className="bg-red-100 text-red-700 text-xs font-semibold px-2 py-1 rounded-full flex items-center gap-1">
            <SoftIcon name="flame" className="w-4 h-4" /> {t('promotionCard.urgentBadge', 'Urgent')}
          </span>
        ) : canAddUrgent && (
          <button
            onClick={onAddUrgent}
            disabled={isAddingUrgent}
            className={`bg-red-50 hover:bg-red-150 border border-red-200 text-red-600 text-xs font-semibold px-2.5 py-1 rounded-full transition-colors flex items-center gap-1 ${isAddingUrgent ? 'opacity-50 cursor-wait' : ''}`}
          >
            {isAddingUrgent ? (
              <><span className="animate-spin w-3 h-3 border-2 border-red-300 border-t-red-600 rounded-full inline-block" /> {t('promotionCard.processing', 'Processing...')}</>
            ) : (
              <><SoftIcon name="flame" className="w-4 h-4" /> {t('promotionCard.addUrgent', '+Urgent €0.99')}</>
            )}
          </button>
        )}
      </div>
    </div>
  );
};

/** Photo, title, place and price. */
export const CardListing: React.FC<{ property: Property }> = ({ property }) => {
  const { t } = useTranslation('seller');
  return (
    <div className="flex gap-4">
      <div className="w-24 h-24 flex-shrink-0 rounded-lg overflow-hidden bg-neutral-100">
        {property.imageUrl ? (
          <img src={optimizeImageUrl(property.imageUrl, { width: 192, quality: 'auto', crop: 'fill' })} alt={property.title || t('common:ui.promotedPropertyCard.property', 'Property')} className="w-full h-full object-cover" loading="lazy" decoding="async" width={96} height={96} />
        ) : (
          <div className="w-full h-full flex items-center justify-center"><SoftIcon name="building" className="w-10 h-10" /></div>
        )}
      </div>
      <div className="flex-1 min-w-0">
        <h4 className="font-semibold text-neutral-800 truncate mb-1">{property.title || t('common:ui.promotedPropertyCard.untitledProperty', 'Untitled Property')}</h4>
        <div className="flex items-center gap-1 text-sm text-neutral-500 mb-2">
          <SoftIcon name="pin" className="w-4 h-4 flex-shrink-0" />
          <span className="truncate">{property.city}, {property.country}</span>
        </div>
        <div className="text-lg font-bold text-primary">
          {property.isNegotiable ? (
            <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-700 text-sm font-semibold px-2 py-1 rounded-full border border-amber-200">
              <SoftIcon name="chat" className="w-4 h-4" />
              {t('property:byNegotiation', 'By Negotiation')}
            </span>
          ) : formatPrice(property.price, property.country)}
        </div>
      </div>
    </div>
  );
};

/** Countdown, the share left as a bar, and the start and end dates. */
export const CardTimeline: React.FC<{ tier: string; start: number; end: number; progressPercent: number }> = ({ tier, start, end, progressPercent }) => {
  const { t } = useTranslation('seller');
  return (
    <div className="mt-4 pt-4 border-t border-neutral-100">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2 text-sm text-neutral-600">
          <SoftIcon name="clock" className="w-5 h-5" />
          <span>{t('promotionCard.timeRemaining', 'Time Remaining')}</span>
        </div>
        <CountdownTimer endDate={end} />
      </div>
      <div className="w-full bg-neutral-100 rounded-full h-2 overflow-hidden">
        <div className={`h-full rounded-full transition-all duration-300 ${progressBar(tier)}`} style={{ width: `${100 - progressPercent}%` }} />
      </div>
      <div className="flex justify-between text-xs text-neutral-400 mt-1">
        <span>{t('promotionCard.started', 'Started:')} {new Date(start).toLocaleDateString()}</span>
        <span>{t('promotionCard.ends', 'Ends:')} {new Date(end).toLocaleDateString()}</span>
      </div>
    </div>
  );
};
