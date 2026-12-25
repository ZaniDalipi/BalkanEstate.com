import React from 'react';
import { useTranslation } from 'react-i18next';
import type { AgentTierConfig } from './tierConfig';

/** The position and View details. */
export const AgentPanelFooter: React.FC<{ currentFeaturedIndex: number; total: number; tierConfig: AgentTierConfig; onView: () => void }> = ({ currentFeaturedIndex, total, tierConfig, onView }) => {
  const { t } = useTranslation(['property']);
  return (
    <div className="px-2 sm:px-3 py-1 sm:py-1.5 bg-gray-50 border-t border-gray-100 flex items-center justify-between">
      <span className="text-[8px] sm:text-[10px] text-gray-500">
        {currentFeaturedIndex + 1}/{total}
      </span>
      <button
        onClick={onView}
        className={`text-[9px] sm:text-[10px] font-bold px-2 py-1 rounded text-white ${tierConfig.gradient} hover:opacity-90 active:scale-95 transition-all touch-manipulation min-h-[28px]`}
      >
        {t('property:map.popup.viewDetails')}
      </button>
    </div>
  );
};
