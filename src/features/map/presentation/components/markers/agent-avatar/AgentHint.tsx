import React from 'react';
import { useTranslation } from 'react-i18next';
import type { AgentTierConfig } from './tierConfig';

/** The first hint beside the button. */
export const AgentHint: React.FC<{ tierConfig: AgentTierConfig; count: number }> = ({ tierConfig, count }) => {
  const { t } = useTranslation(['property']);
  return (
    <div
      className="absolute right-14 md:right-16 top-1/2 -translate-y-1/2 animate-fade-in"
      style={{ animation: 'fadeIn 0.3s ease-out' }}
    >
      <div
        className="bg-white/95 backdrop-blur-sm px-3 py-2 rounded-lg shadow-lg border-l-4 whitespace-nowrap"
        style={{ borderLeftColor: tierConfig.color }}
      >
        <p className="text-[11px] font-semibold text-gray-800">
          {t('property:map.popup.promotedCount', { count })}
        </p>
        <p className="text-[9px] text-gray-500">{t('property:map.agentHint')}</p>
      </div>
      {/* Arrow pointing to button */}
      <div
        className="absolute left-full top-1/2 -translate-y-1/2 w-0 h-0 border-t-[6px] border-t-transparent border-b-[6px] border-b-transparent border-l-[6px]"
        style={{ borderLeftColor: 'white' }}
      />
    </div>
  );
};
