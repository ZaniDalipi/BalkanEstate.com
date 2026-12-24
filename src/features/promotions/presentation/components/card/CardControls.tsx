import React from 'react';
import { useTranslation } from 'react-i18next';
import { ChartBarIcon, ClockIcon } from '@/src/shared/icons';

/** Renew automatically when it ends; locked once the promotion has ended. */
export const AutoExtendToggle: React.FC<{ checked: boolean; isExpired: boolean; onChange: (on: boolean) => void }> = ({ checked, isExpired, onChange }) => {
  const { t } = useTranslation('seller');
  return (
    <div className="mt-4 pt-4 border-t border-neutral-100">
      <label className={`flex items-center justify-between ${isExpired ? 'opacity-50' : 'cursor-pointer'}`}>
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-neutral-700">{t('promotionCard.autoExtend', 'Auto-Extend')}</span>
          <span className="text-xs text-neutral-400">{t('promotionCard.renewAutomatically', '(renew automatically)')}</span>
        </div>
        <div className="relative">
          <input
            type="checkbox"
            checked={checked}
            onChange={(e) => !isExpired && onChange(e.target.checked)}
            disabled={isExpired}
            className="sr-only peer"
          />
          <div className={`w-11 h-6 ${isExpired ? 'bg-neutral-100 cursor-not-allowed' : 'bg-neutral-200'} peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-primary/20 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-neutral-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary peer-disabled:opacity-50`} />
        </div>
      </label>
      {isExpired && <p className="text-xs text-neutral-400 mt-1">{t('promotionCard.enableAutoExtend', 'Extend your promotion to enable auto-extend')}</p>}
      {!isExpired && checked && <p className="text-xs text-green-600 mt-1">{t('promotionCard.autoRenewMessage', 'Your promotion will automatically renew when it expires')}</p>}
    </div>
  );
};

/** Open the listing, see the history, extend. */
export const CardActions: React.FC<{ onView: () => void; onHistory: () => void; onExtend: () => void }> = ({ onView, onHistory, onExtend }) => {
  const { t } = useTranslation('seller');
  const historyLabel = t('common:ui.promotedPropertyCard.viewPromotionHistory', 'View Promotion History');
  return (
    <div className="mt-4 flex gap-2">
      <button onClick={onView} className="flex-1 bg-primary/10 text-primary hover:bg-primary hover:text-white font-semibold py-2 px-4 rounded-lg transition-colors text-sm">
        {t('promotionCard.viewListing', 'View Listing')}
      </button>
      <button
        onClick={onHistory}
        className="px-3 py-2 bg-neutral-100 text-neutral-600 hover:bg-neutral-200 rounded-lg transition-colors text-sm font-medium flex items-center gap-1.5"
        title={historyLabel}
        aria-label={historyLabel}
      >
        <ChartBarIcon className="w-4 h-4" />
      </button>
      <button onClick={onExtend} className="px-4 py-2 bg-primary hover:bg-primary-dark text-white rounded-lg shadow-md hover:shadow-lg transition-all text-sm font-bold flex items-center gap-1.5">
        <ClockIcon className="w-4 h-4" />
        {t('promotionCard.extend', 'Extend')}
      </button>
    </div>
  );
};
