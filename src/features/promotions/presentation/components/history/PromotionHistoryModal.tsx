import React, { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { XMarkIcon } from '@/src/shared/icons';
import { SoftIcon } from '@/src/shared/illustrations';
import { useEscapeLayer } from '@/src/shared/hooks/useEscapeLayer';
import { usePromotionHistory } from '../../hooks/usePromotionHistory';
import { HistoryEntry, HistoryTotals } from './HistoryParts';

interface PromotionHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  propertyId: string;
  propertyTitle: string;
}

/** A listing's past promotions: totals, then a timeline of each. */
const PromotionHistoryModal: React.FC<PromotionHistoryModalProps> = ({ isOpen, onClose, propertyId, propertyTitle }) => {
  const { t } = useTranslation(['seller', 'common']);
  const { history, totals, isLoading, error, retry } = usePromotionHistory(propertyId, isOpen);
  const layerRef = useRef<HTMLDivElement>(null);
  useEscapeLayer(layerRef, onClose, isOpen);

  if (!isOpen) return null;

  return (
    <div ref={layerRef} className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex min-h-screen items-center justify-center p-4">
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
        <div className="relative bg-white rounded-2xl shadow-lg w-full max-w-2xl max-h-[90vh] overflow-hidden" role="dialog" aria-modal="true" aria-label={t('seller:promotionHistory.title', 'Promotion History')}>
          <div className="bg-primary p-6 text-white">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="bg-white/95 p-1.5 rounded-xl"><SoftIcon name="chart" className="w-7 h-7" /></div>
                <div>
                  <h2 className="text-xl font-bold">{t('seller:promotionHistory.title', 'Promotion History')}</h2>
                  <p className="text-white/80 text-sm truncate max-w-xs">{propertyTitle}</p>
                </div>
              </div>
              <button onClick={onClose} aria-label={t('common:close', 'Close')} className="bg-white/20 hover:bg-white/30 p-2 rounded-full transition-colors">
                <XMarkIcon className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="p-6 overflow-y-auto max-h-[calc(90vh-120px)]">
            {isLoading ? (
              <div className="space-y-4">
                {[1, 2, 3].map((i) => <div key={i} className="animate-pulse bg-neutral-100 rounded-xl p-4 h-24" />)}
              </div>
            ) : error ? (
              <div className="text-center py-8">
                <p className="text-red-500" role="alert">{error}</p>
                <button onClick={retry} className="mt-4 bg-primary text-white px-4 py-2 rounded-lg hover:bg-primary-dark transition-colors">
                  {t('common:retry', 'Retry')}
                </button>
              </div>
            ) : (
              <>
                <HistoryTotals totals={totals} />
                {history.length === 0 ? (
                  <div className="text-center py-8 text-neutral-500">
                    <p>{t('seller:promotionHistory.noHistoryFound', 'No promotion history found for this property.')}</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <h3 className="font-semibold text-neutral-700 mb-2">{t('seller:promotionHistory.promotionTimeline', 'Promotion Timeline')}</h3>
                    {history.map((item) => <HistoryEntry key={item._id} item={item} />)}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default PromotionHistoryModal;
