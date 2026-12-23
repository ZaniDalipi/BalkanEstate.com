import React from 'react';
import type { Property, PromotionTierType } from '@/src/shared/types';
import { useMyListings } from '@/src/features/properties';
import type { BackendPromotion } from '../../../domain/promotionTypes';
import type { PromotionDialog } from '../../hooks/useMyPromotions';
import PromotionModal from '../selector/PromotionModal';
import PromotionHistoryModal from '../history/PromotionHistoryModal';
import ListingPickerDialog from './ListingPickerDialog';

const titleOf = (p: Property) => p.title || `${p.address}, ${p.city}`;
const endOf = (p: Property) => (p.promotionEndDate ? new Date(p.promotionEndDate) : undefined);
const tierOf = (p: Property) => p.promotionTier as PromotionTierType | undefined;

/** The listing picker (with the owner's listings), or one of the dialogs for a promoted listing. */
const MyPromotionsDialogs: React.FC<{
  dialog: PromotionDialog | null;
  promotions: Record<string, BackendPromotion>;
  open: (dialog: PromotionDialog) => void;
  close: () => void;
  closeAndRefresh: () => void;
}> = ({ dialog, promotions, open, close, closeAndRefresh }) => {
  if (!dialog) return null;
  switch (dialog.kind) {
    case 'picker':
      return <PickerWithListings onPick={(property) => open({ kind: 'promote', property })} onClose={close} />;
    case 'promote':
      return <PromotionModal isOpen onClose={close} propertyId={dialog.property.id} propertyTitle={titleOf(dialog.property)} onSuccess={closeAndRefresh} elevated />;
    case 'extend':
      return (
        <PromotionModal
          isOpen onClose={close} propertyId={dialog.property.id} propertyTitle={titleOf(dialog.property)} onSuccess={closeAndRefresh}
          isExtension currentTier={tierOf(dialog.property)} currentEndDate={endOf(dialog.property)}
        />
      );
    case 'urgent':
      return (
        <PromotionModal
          isOpen onClose={close} propertyId={dialog.property.id} propertyTitle={titleOf(dialog.property)} onSuccess={closeAndRefresh}
          focusUrgent currentTier={tierOf(dialog.property)} currentEndDate={endOf(dialog.property)}
          promotionId={promotions[dialog.property.id]?._id} hasUrgentBadge={dialog.property.hasUrgentBadge}
        />
      );
    case 'history':
      return <PromotionHistoryModal isOpen onClose={close} propertyId={dialog.property.id} propertyTitle={titleOf(dialog.property)} />;
  }
};

/** The owner's listings are only loaded while the picker is open. */
const PickerWithListings: React.FC<{ onPick: (p: Property) => void; onClose: () => void }> = ({ onPick, onClose }) => {
  const { listings, isLoading } = useMyListings({ enablePolling: false });
  return <ListingPickerDialog listings={listings} isLoading={isLoading} onPick={onPick} onClose={onClose} />;
};

export default MyPromotionsDialogs;
