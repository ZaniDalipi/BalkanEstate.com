import React from 'react';
import { useTranslation } from 'react-i18next';
import MapOptionsPanel from '../MapOptionsPanel';
import type { MapFilterControlsProps } from './mapFilterControlsProps';

type Props = Pick<
  MapFilterControlsProps,
  | 'isMapOptionsOpen'
  | 'setIsMapOptionsOpen'
  | 'selectedMapOption'
  | 'selectedClimateRisk'
  | 'handleMapOptionChange'
  | 'handleClimateRiskChange'
>;

/** The phone Map button and its options panel. */
export const MobileMapOptionsButton: React.FC<Props> = ({ isMapOptionsOpen, setIsMapOptionsOpen, selectedMapOption, selectedClimateRisk, handleMapOptionChange, handleClimateRiskChange }) => {
  const { t } = useTranslation(['search']);
  return (
    <div className="relative">
      <button
        onClick={() => setIsMapOptionsOpen(!isMapOptionsOpen)}
        className={`flex items-center justify-center gap-1 px-2.5 py-2 text-xs font-semibold rounded-xl transition-all active:scale-95 ${
          isMapOptionsOpen || selectedClimateRisk !== 'none'
            ? 'bg-blue-500 text-white'
            : 'text-gray-700 hover:bg-white/50'
        }`}
      >
        <span>{t('search:map.options.mapButton', 'Map')}</span>
        <svg
          className={`w-3 h-3 transition-transform ${isMapOptionsOpen ? 'rotate-180' : ''}`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2.5}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </button>
      {/* Map Options Panel dropdown */}
      {isMapOptionsOpen && (
        <div className="absolute top-full right-0 mt-2 z-[1010]">
          <MapOptionsPanel
            selectedMapOption={selectedMapOption}
            selectedClimateRisk={selectedClimateRisk}
            onMapOptionChange={handleMapOptionChange}
            onClimateRiskChange={handleClimateRiskChange}
            isOpen={isMapOptionsOpen}
            onClose={() => setIsMapOptionsOpen(false)}
            isMobile={true}
          />
        </div>
      )}
    </div>
  );
};
