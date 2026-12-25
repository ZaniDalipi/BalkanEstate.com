import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Map3DControlsProps } from './map3DControlsProps';

/** The floor panel on the left: the building's floors with this one lit, Enter (360° tour) and Hide. */
export const FloorLevelPanel: React.FC<Pick<Map3DControlsProps, 'isEnteringBuilding' | 'floorNumber' | 'totalFloors' | 'virtualTour360Url' | 'setShowFloorIndicator' | 'handleEnterBuilding'>> = ({ isEnteringBuilding, floorNumber, totalFloors, virtualTour360Url, setShowFloorIndicator, handleEnterBuilding }) => {
  const { t } = useTranslation(['property']);
  return (
    <div className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 z-20">
      <div className="flex flex-col items-center gap-2 bg-slate-900/90 backdrop-blur-sm rounded-2xl shadow-lg border border-slate-700/50 px-3 sm:px-4 py-3 sm:py-4"
           style={{ minWidth: '72px' }}>

        {/* FLOOR badge */}
        <div className="bg-primary text-white text-[9px] sm:text-[10px] font-bold uppercase tracking-wide px-3 py-1 rounded-full shadow-md">
          {t('property:floorIndicator.title', 'Floor')}
        </div>

        {/* Mini building visualization - split floor slabs */}
        <div className="relative w-10 sm:w-12 flex flex-col-reverse"
             style={{ height: `clamp(100px, 20vh, 200px)`, gap: '2px' }}>
          {Array.from({ length: totalFloors! }).map((_, i) => {
            const floor = i + 1;
            const isHighlighted = floor === floorNumber;

            return (
              <div
                key={floor}
                className="rounded-[2px]"
                style={{
                  flex: 1,
                  background: isHighlighted
                    ? 'linear-gradient(90deg, #22c55e, #10b981)'
                    : floor % 2 === 0 ? '#374151' : '#4b5563',
                  boxShadow: isHighlighted
                    ? '0 0 8px rgba(34, 197, 94, 0.6), inset 0 1px 0 rgba(255,255,255,0.2)'
                    : 'inset 0 1px 0 rgba(255,255,255,0.05)',
                }}
              />
            );
          })}
        </div>
        {/* Ground line */}
        <div className="w-12 sm:w-14 h-1 bg-gradient-to-r from-slate-600 via-slate-500 to-slate-600 rounded-sm -mt-1" />

        {/* Floor number */}
        <div className="flex flex-col items-center -mt-1">
          <span className="text-xl sm:text-2xl font-bold text-white leading-none">{floorNumber}</span>
          <span className="text-[9px] sm:text-[10px] text-slate-400 font-medium mt-0.5">
            {t('property:floorIndicator.ofFloors', 'of {{total}} floors', { total: totalFloors })}
          </span>
        </div>

        {/* Enter button (360 tour) */}
        {virtualTour360Url && (
          <button
            onClick={handleEnterBuilding}
            disabled={isEnteringBuilding}
            className="w-full flex items-center justify-center gap-1.5 px-3 py-2 bg-primary hover:bg-primary-dark text-white text-[10px] sm:text-xs font-bold rounded-lg shadow-md transition-all disabled:opacity-70"
          >
            {isEnteringBuilding ? (
              <span className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <>
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M3 12h18m-6-6l6 6-6 6" />
                </svg>
                <span>{t('property:floorIndicator.enter', 'Enter')}</span>
              </>
            )}
          </button>
        )}

        {/* Hide link */}
        <button
          onClick={() => setShowFloorIndicator(false)}
          className="text-[9px] sm:text-[10px] text-slate-500 hover:text-slate-300 transition-colors font-medium"
        >
          {t('property:floorIndicator.hide', 'Hide')}
        </button>
      </div>
    </div>
  );
};
