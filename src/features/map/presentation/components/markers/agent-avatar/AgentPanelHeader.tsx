import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import type { AgentTierConfig } from './tierConfig';

/** The panel's tier banner and Close. */
export const AgentPanelHeader: React.FC<{ tierConfig: AgentTierConfig; onClose: () => void }> = ({ tierConfig, onClose }) => {
  const { t } = useTranslation(['property']);
  return (
    <div className={`${tierConfig.gradient} px-2 sm:px-3 py-1.5 sm:py-2 flex items-center justify-between`}>
      <div className="flex items-center gap-1.5 sm:gap-2">
        <div className="w-6 h-6 sm:w-7 sm:h-7 bg-white/95 rounded-full flex items-center justify-center">
          <SoftIcon name={tierConfig.icon} className="w-5 h-5 sm:w-6 sm:h-6" />
        </div>
        <div>
          <p className="text-white text-[8px] sm:text-[10px] font-medium opacity-90">{t('property:map.popup.recommendation')}</p>
          <p className="text-white font-bold text-[10px] sm:text-xs">{tierConfig.label}</p>
        </div>
      </div>
      <button
        onClick={onClose}
        className="w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center transition-all active:scale-95 touch-manipulation bg-white/20 hover:bg-white/30"
        aria-label={t('common:ui.mapAgentAvatar.closePanel', 'Close panel')}
      >
        <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </div>
  );
};
