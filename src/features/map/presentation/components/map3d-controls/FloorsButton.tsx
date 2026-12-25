import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Map3DControlsProps } from './map3DControlsProps';

/** The floor panel tucked away: a small building with this floor lit. */
export const FloorsButton: React.FC<Pick<Map3DControlsProps, 'floorNumber' | 'totalFloors' | 'setShowFloorIndicator'>> = ({ floorNumber, totalFloors, setShowFloorIndicator }) => {
  const { t } = useTranslation(['property']);
  return (
    <button
      onClick={() => setShowFloorIndicator(true)}
      className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 z-20 flex items-center gap-2 px-3 py-2.5 bg-slate-900/90 hover:bg-slate-800 text-white rounded-xl shadow-lg border border-slate-600/50 transition-all group"
    >
      <div className="flex flex-col items-center gap-0.5">
        <div className="w-4 h-6 rounded-t-sm border border-slate-500/60 bg-slate-700/50 relative overflow-hidden">
          {totalFloors && floorNumber && (
            <div
              className="absolute left-0 right-0 bg-emerald-500/80"
              style={{
                height: `${100 / totalFloors}%`,
                bottom: `${((floorNumber - 1) / totalFloors) * 100}%`,
              }}
            />
          )}
        </div>
        <div className="w-5 h-0.5 bg-slate-500 rounded-full" />
      </div>
      <div className="flex flex-col">
        <span className="text-[10px] sm:text-xs font-bold leading-tight">{t('property:floorIndicator.title', 'Floors')}</span>
        <span className="text-[9px] sm:text-[10px] text-emerald-400 font-semibold leading-tight">{floorNumber}/{totalFloors}</span>
      </div>
    </button>
  );
};
