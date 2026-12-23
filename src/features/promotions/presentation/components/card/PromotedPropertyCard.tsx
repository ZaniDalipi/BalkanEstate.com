import React from 'react';
import type { Property } from '@/src/shared/types';
import type { BackendPromotion } from '../../../domain/promotionTypes';
import { promotionTimeline } from '../../../domain/promotionTimeline';
import { cardBorder } from './cardStyles';
import { AutoExtendPendingBanner, ExpiringSoonBanner } from './CardBanners';
import { CardHeader, CardListing, CardTimeline } from './CardSections';
import { AutoExtendToggle, CardActions } from './CardControls';

export interface PromotedPropertyCardProps {
  property: Property;
  promotion?: BackendPromotion;
  onViewProperty: (propertyId: string) => void;
  onExtend: (property: Property) => void;
  onAddUrgent: (promotionId: string) => void;
  onToggleAutoExtend: (promotionId: string, autoExtend: boolean) => void;
  onCompleteAutoExtend: (promotionId: string) => void;
  onViewHistory: (property: Property) => void;
  isAddingUrgent?: boolean;
}

/** One promoted listing: banners, tier, listing, time left, auto-extend and actions. */
const PromotedPropertyCard: React.FC<PromotedPropertyCardProps> = ({
  property, promotion, onViewProperty, onExtend, onAddUrgent, onToggleAutoExtend, onCompleteAutoExtend, onViewHistory, isAddingUrgent = false,
}) => {
  const tier = property.promotionTier || 'standard';
  const end = property.promotionEndDate || 0;
  const { progressPercent, daysRemaining, isExpiringSoon, isExpired } = promotionTimeline(property, Date.now());
  const pending = promotion?.autoExtendStatus === 'pending';
  const promotionId = promotion?._id;

  return (
    <div className={`bg-white rounded-xl border-2 ${cardBorder(tier)} hover:shadow-lg transition-all duration-300 overflow-hidden`}>
      {pending && promotion?.autoExtendCheckoutUrl && promotionId && <AutoExtendPendingBanner onComplete={() => onCompleteAutoExtend(promotionId)} />}
      {isExpiringSoon && !isExpired && !pending && <ExpiringSoonBanner daysRemaining={daysRemaining} onExtend={() => onExtend(property)} />}

      <div className="p-4">
        <CardHeader
          tier={tier}
          urgent={!!property.hasUrgentBadge}
          canAddUrgent={!isExpired && !!promotionId}
          isAddingUrgent={isAddingUrgent}
          onAddUrgent={() => promotionId && onAddUrgent(promotionId)}
        />
        <CardListing property={property} />
        <CardTimeline tier={tier} start={property.promotionStartDate || 0} end={end} progressPercent={progressPercent} />
        {promotionId && (
          <AutoExtendToggle checked={promotion?.autoExtend || false} isExpired={isExpired} onChange={(on) => onToggleAutoExtend(promotionId, on)} />
        )}
        <CardActions onView={() => onViewProperty(property.id)} onHistory={() => onViewHistory(property)} onExtend={() => onExtend(property)} />
      </div>
    </div>
  );
};

export default React.memo(PromotedPropertyCard);
