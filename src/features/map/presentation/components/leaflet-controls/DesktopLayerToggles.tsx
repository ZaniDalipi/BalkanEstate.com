import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import MapOptionsPanel from '../MapOptionsPanel';
import type { MapFilterControlsProps } from './mapFilterControlsProps';

type Props = Pick<
  MapFilterControlsProps,
  | 'isLegendOpen'
  | 'setIsLegendOpen'
  | 'showCadastre'
  | 'setShowCadastre'
  | 'showLandmarks'
  | 'setShowLandmarks'
  | 'show3DBuildings'
  | 'setShow3DBuildings'
  | 'showMeasurement'
  | 'setShowMeasurement'
  | 'isMapOptionsOpen'
  | 'setIsMapOptionsOpen'
  | 'selectedMapOption'
  | 'selectedClimateRisk'
  | 'handleMapOptionChange'
  | 'handleClimateRiskChange'
>;

/** Climate risks (with its panel), 3D, landmarks, parcels, measure and legend. */
export const DesktopLayerToggles: React.FC<Props> = ({ isLegendOpen, setIsLegendOpen, showCadastre, setShowCadastre, showLandmarks, setShowLandmarks, show3DBuildings, setShow3DBuildings, showMeasurement, setShowMeasurement, isMapOptionsOpen, setIsMapOptionsOpen, selectedMapOption, selectedClimateRisk, handleMapOptionChange, handleClimateRiskChange }) => {
  const { t } = useTranslation(['search']);
  return (
    <div className="relative">
      {/* Climate dropdown - rendered outside overflow container */}
      {isMapOptionsOpen && (
        <div className="absolute bottom-full left-0 mb-2 z-[1010]">
          <MapOptionsPanel
            selectedMapOption={selectedMapOption}
            selectedClimateRisk={selectedClimateRisk}
            onMapOptionChange={handleMapOptionChange}
            onClimateRiskChange={handleClimateRiskChange}
            isOpen={isMapOptionsOpen}
            onClose={() => setIsMapOptionsOpen(false)}
            showMapOptions={false}
            isMobile={false}
          />
        </div>
      )}
      <div className="flex items-center gap-1.5 bg-white/80 backdrop-blur-md border border-white/50 p-1.5 landscape:p-1 rounded-full shadow-md shadow-black/10 overflow-x-auto scrollbar-hide">
        {/* Climate Risks Button */}
        <button
          onClick={() => setIsMapOptionsOpen(!isMapOptionsOpen)}
          className={`flex flex-col items-center flex-shrink-0 whitespace-nowrap gap-0.5 px-3 py-1.5 text-xs landscape:px-2 landscape:py-1 font-semibold rounded-full transition-all flex-shrink-0 ${
            isMapOptionsOpen || selectedClimateRisk !== 'none'
              ? 'bg-blue-500 text-white'
              : 'bg-white text-gray-700 hover:bg-gray-50 shadow-sm'
          }`}
          aria-label={t('search:map.climateRisks.title', 'Climate Risks')}
          aria-haspopup="menu"
          aria-expanded={isMapOptionsOpen}
        >
          <SoftIcon name="thermometer" className="w-5 h-5" />
          <span className="leading-none landscape:hidden">{t('search:map.climateRisks.title', 'Climate Risks')}</span>
        </button>

        {/* Separator */}
        <div className="w-px h-5 bg-gray-300/50" />

      {/* 3D Buildings Toggle */}
      <button
        onClick={() => setShow3DBuildings(!show3DBuildings)}
        className={`flex flex-col items-center flex-shrink-0 whitespace-nowrap gap-0.5 px-2.5 py-1.5 text-xs landscape:px-2 landscape:py-1 font-semibold rounded-full transition-all ${
          show3DBuildings
            ? 'bg-slate-700 text-white'
            : 'text-neutral-600 hover:bg-neutral-200'
        }`}
        aria-label={t('search:map.buildings3D', '3D Buildings')}
        aria-pressed={show3DBuildings}
      >
        <SoftIcon name="cube" className="w-5 h-5" />
        <span className="leading-none landscape:hidden">{t('search:map.buildings3D', '3D')}</span>
      </button>

      {/* Landmarks Toggle */}
      <button
        onClick={() => setShowLandmarks(!showLandmarks)}
        className={`flex flex-col items-center flex-shrink-0 whitespace-nowrap gap-0.5 px-2.5 py-1.5 text-xs landscape:px-2 landscape:py-1 font-semibold rounded-full transition-all ${
          showLandmarks
            ? 'bg-primary text-white'
            : 'text-neutral-600 hover:bg-neutral-200'
        }`}
        aria-label={t('search:map.landmarks', 'Landmarks')}
        aria-pressed={showLandmarks}
      >
        <SoftIcon name="landmark" className="w-5 h-5" />
        <span className="leading-none landscape:hidden">{t('search:map.poi', 'POI')}</span>
      </button>

      {/* Cadastre Toggle */}
      <button
        onClick={() => setShowCadastre(!showCadastre)}
        className={`flex flex-col items-center flex-shrink-0 whitespace-nowrap gap-0.5 px-2.5 py-1.5 text-xs landscape:px-2 landscape:py-1 font-semibold rounded-full transition-all ${
          showCadastre
            ? 'bg-orange-500 text-white'
            : 'text-neutral-600 hover:bg-neutral-200'
        }`}
        aria-label={t('search:map.cadastralParcels')}
        aria-pressed={showCadastre}
      >
        <SoftIcon name="mapGrid" className="w-5 h-5" />
        <span className="leading-none landscape:hidden">{t('search:map.parcels', 'Parcels')}</span>
      </button>

      {/* Measurement Tool Toggle */}
      <button
        onClick={() => setShowMeasurement(!showMeasurement)}
        className={`flex flex-col items-center flex-shrink-0 whitespace-nowrap gap-0.5 px-2.5 py-1.5 text-xs landscape:px-2 landscape:py-1 font-semibold rounded-full transition-all ${
          showMeasurement
            ? 'bg-emerald-600 text-white'
            : 'text-neutral-600 hover:bg-neutral-200'
        }`}
        aria-label={t('search:map.measure', 'Measure land')}
        aria-pressed={showMeasurement}
      >
        <SoftIcon name="ruler" className="w-5 h-5" />
        <span className="leading-none landscape:hidden">{t('search:map.measure', 'Measure')}</span>
      </button>

      {/* Legend Toggle */}
      <button
        onClick={() => setIsLegendOpen(!isLegendOpen)}
        className={`flex flex-col items-center flex-shrink-0 whitespace-nowrap gap-0.5 px-2.5 py-1.5 text-xs landscape:px-2 landscape:py-1 font-semibold rounded-full transition-all ${
          isLegendOpen
            ? 'bg-amber-500 text-white'
            : 'text-neutral-600 hover:bg-neutral-200'
        }`}
        aria-label={t('search:map.legend', 'Legend')}
        aria-pressed={isLegendOpen}
      >
        <SoftIcon name="legend" className="w-5 h-5" />
        <span className="leading-none landscape:hidden">{t('search:map.legend', 'Legend')}</span>
      </button>
      </div>
    </div>
  );
};
