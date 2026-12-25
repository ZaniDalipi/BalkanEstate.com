import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import type { Map3DControlsProps } from './map3DControlsProps';

/** The 360° tour button for villas, houses and land. */
export const Tour360Button: React.FC<Pick<Map3DControlsProps, 'isEnteringBuilding' | 'handleEnterBuilding'>> = ({ isEnteringBuilding, handleEnterBuilding }) => {
  const { t } = useTranslation(['property']);
  return (
    <div className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 z-20">
      <button
        onClick={handleEnterBuilding}
        disabled={isEnteringBuilding}
        className="flex flex-col items-center gap-1.5 px-3 sm:px-4 py-3 sm:py-4 bg-slate-900/95 backdrop-blur-sm hover:bg-slate-800 rounded-xl shadow-lg border border-slate-700/50 transition-all group"
      >
        {isEnteringBuilding ? (
          <>
            <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            <span className="text-[10px] sm:text-xs text-white font-medium">
              {t('property:virtualTour.entering', 'Entering...')}
            </span>
          </>
        ) : (
          <>
            <div className="w-12 h-12 sm:w-14 sm:h-14 flex items-center justify-center bg-white/95 rounded-full border-2 border-emerald-400 shadow-lg transition-transform">
              <SoftIcon name="tour360" className="w-9 h-9 sm:w-10 sm:h-10" />
            </div>
            <span className="text-[10px] sm:text-xs text-white font-bold">{t('property:virtualTour.tourButton', '360° Tour')}</span>
          </>
        )}
      </button>
    </div>
  );
};
