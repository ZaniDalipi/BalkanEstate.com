import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Agent } from '@/src/shared/types/models';
import { SoftIcon } from '@/src/shared/illustrations';

/** The agency's logo and name in the top bar; opens the agency's page. */
const AgencyBrandButton: React.FC<{ agent: Agent; onClick: () => void }> = ({ agent, onClick }) => {
  const { t } = useTranslation(['agents']);
  return (
    <button
        onClick={onClick}
        className="flex items-center gap-2.5 sm:gap-3 hover:bg-white/[0.08] px-2.5 sm:px-4 py-1.5 rounded-xl transition-all cursor-pointer border border-transparent hover:border-white/[0.1]"
    >
        {/* Logo in glass container */}
        <div className="relative flex-shrink-0">
            {agent.agencyLogo ? (
                <div className="relative w-9 h-9 sm:w-10 sm:h-10 rounded-xl overflow-hidden border border-white/20 shadow-lg shadow-black/20">
                    {/* Blurred background of the same image */}
                    <img
                        src={agent.agencyLogo}
                        alt=""
                        className="absolute inset-0 w-full h-full object-cover scale-150 blur-sm opacity-40"
                    />
                    {/* Glass layer */}
                    <div className="absolute inset-0 bg-white/70 backdrop-blur-sm" />
                    {/* Actual logo, properly contained */}
                    <img
                        src={agent.agencyLogo}
                        alt={agent.agencyName}
                        className="relative w-full h-full object-contain p-1"
                    />
                </div>
            ) : (
                <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-white/95 border border-white/20 flex items-center justify-center shadow-lg shadow-black/10">
                    <SoftIcon name="building" className="w-7 h-7 sm:w-8 sm:h-8" />
                </div>
            )}
        </div>
        <div className="text-left min-w-0">
            <p className="text-sm sm:text-base font-semibold text-white leading-tight truncate max-w-[120px] sm:max-w-[200px]">{agent.agencyName}</p>
            <p className="text-[10px] sm:text-xs text-white/60 hidden sm:block font-medium">{t('profilePage.header.viewAgencyProfile')}</p>
        </div>
    </button>
  );
};

export default AgencyBrandButton;
