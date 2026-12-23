import React, { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import Modal from '@/src/shared/components/ui/Modal';
import { useEscapeLayer } from '@/src/shared/hooks/useEscapeLayer';
import type { PromotionTierType } from '../../../domain/promotionTypes';
import PromotionSelector from './PromotionSelector';

interface PromotionModalProps {
  isOpen: boolean;
  onClose: () => void;
  propertyId: string;
  propertyTitle?: string;
  onSuccess?: () => void;
  /** Extending the running promotion. */
  isExtension?: boolean;
  promotionId?: string;
  currentTier?: PromotionTierType;
  currentEndDate?: Date;
  /** Adding the urgent badge. */
  focusUrgent?: boolean;
  hasUrgentBadge?: boolean;
  /** Full-screen card on a grey page (My Promotions). */
  elevated?: boolean;
}

/** The promotion picker in a full-screen dialog. Success calls back, then closes. */
const PromotionModal: React.FC<PromotionModalProps> = ({
  isOpen, onClose, propertyId, onSuccess, isExtension = false, promotionId, currentTier, currentEndDate,
  focusUrgent = false, hasUrgentBadge = false, elevated = false,
}) => {
  const { t } = useTranslation();
  const layerRef = useRef<HTMLDivElement>(null);
  // The standard dialog handles Esc itself; the full-screen one closes here.
  useEscapeLayer(layerRef, onClose, isOpen && elevated);
  if (!isOpen) return null;

  const selector = (
    <PromotionSelector
      propertyId={propertyId}
      onSuccess={() => { onSuccess?.(); onClose(); }}
      onSkip={onClose}
      inModal={false}
      isExtension={isExtension}
      promotionId={promotionId}
      currentTier={currentTier}
      currentEndDate={currentEndDate}
      focusUrgent={focusUrgent}
      hasUrgentBadge={hasUrgentBadge}
    />
  );

  if (!elevated) {
    return <Modal isOpen={isOpen} onClose={onClose} size="5xl" fullScreenBreakpoint="always">{selector}</Modal>;
  }

  return (
    <div ref={layerRef} className="fixed inset-0 z-[5000] bg-[#f5f5f7] overflow-y-auto" role="dialog" aria-modal="true" aria-label={t('common:promotions.promoteYourListing', 'Promote your listing')}>
      <button
        onClick={onClose}
        className="fixed top-4 right-4 z-[5001] min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full bg-white/80 backdrop-blur-md hover:bg-white text-neutral-500 hover:text-neutral-800 transition-all shadow-lg shadow-black/5 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
        aria-label={t('common:ui.promotionModal.closeModal', 'Close modal')}
      >
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
      <div className="min-h-full flex items-start justify-center px-4 py-8 sm:px-6 md:px-8 lg:py-12">
        <div className="w-full max-w-5xl bg-white rounded-2xl shadow-md shadow-black/[0.08] ring-1 ring-black/[0.04] overflow-hidden">
          {selector}
        </div>
      </div>
    </div>
  );
};

export default PromotionModal;
