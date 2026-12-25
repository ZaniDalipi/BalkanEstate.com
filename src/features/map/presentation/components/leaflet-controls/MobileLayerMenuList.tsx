import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import { GLASS_PANEL_STYLE } from './glassPanelStyle';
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
  | 'setIsLayerMenuOpen'
>;

/** The phone layers menu: legend, landmarks, measure, 3D and parcels. */
export const MobileLayerMenuList: React.FC<Props> = ({ isLegendOpen, setIsLegendOpen, showCadastre, setShowCadastre, showLandmarks, setShowLandmarks, show3DBuildings, setShow3DBuildings, showMeasurement, setShowMeasurement, setIsLayerMenuOpen }) => {
  const { t } = useTranslation(['search']);
  return (
    <div
      className="flex flex-col gap-0.5 p-2 rounded-2xl shadow-lg border border-white/40"
      style={GLASS_PANEL_STYLE}
    >
      {/* Legend Toggle */}
      <button
        onClick={() => {
          setIsLegendOpen((p) => !p);
          setIsLayerMenuOpen(false);
        }}
        className={`flex items-center gap-3.5 px-4 py-3.5 rounded-2xl transition-all active:scale-[0.98] ${
          isLegendOpen
            ? 'bg-amber-500 text-white shadow-lg'
            : 'text-neutral-700 hover:bg-neutral-100/80'
        }`}
      >
        <SoftIcon name="legend" className="w-6 h-6 flex-shrink-0" />
        <span className="text-[15px] font-semibold">{t('search:map.legend', 'Legend')}</span>
      </button>

      {/* Landmarks Toggle */}
      <button
        onClick={() => setShowLandmarks(!showLandmarks)}
        className={`flex items-center gap-3.5 px-4 py-3.5 rounded-2xl transition-all active:scale-[0.98] ${
          showLandmarks
            ? 'bg-primary text-white shadow-lg'
            : 'text-neutral-700 hover:bg-neutral-100/80'
        }`}
      >
        <SoftIcon name="landmark" className="w-6 h-6 flex-shrink-0" />
        <span className="text-[15px] font-semibold">{t('search:map.pointsOfInterest', 'Points of Interest')}</span>
      </button>

      {/* Measurement Tool Toggle */}
      <button
        onClick={() => {
          setShowMeasurement(!showMeasurement);
          setIsLayerMenuOpen(false);
        }}
        className={`flex items-center gap-3.5 px-4 py-3.5 rounded-2xl transition-all active:scale-[0.98] ${
          showMeasurement
            ? 'bg-emerald-500 text-white shadow-lg'
            : 'text-neutral-700 hover:bg-neutral-100/80'
        }`}
      >
        <SoftIcon name="ruler" className="w-6 h-6 flex-shrink-0" />
        <span className="text-[15px] font-semibold">{t('search:map.measureDistance', 'Measure Distance')}</span>
      </button>

      {/* 3D Buildings Toggle */}
      <button
        onClick={() => setShow3DBuildings(!show3DBuildings)}
        className={`flex items-center gap-3.5 px-4 py-3.5 rounded-2xl transition-all active:scale-[0.98] ${
          show3DBuildings
            ? 'bg-gradient-to-r from-slate-600 to-slate-700 text-white shadow-lg'
            : 'text-neutral-700 hover:bg-neutral-100/80'
        }`}
      >
        <SoftIcon name="building" className="w-6 h-6 flex-shrink-0" />
        <span className="text-[15px] font-semibold">{t('search:map.buildings3D', '3D Buildings')}</span>
      </button>

      {/* Cadastre Toggle */}
      <button
        onClick={() => setShowCadastre(!showCadastre)}
        className={`flex items-center gap-3.5 px-4 py-3.5 rounded-2xl transition-all active:scale-[0.98] ${
          showCadastre
            ? 'bg-orange-500 text-white shadow-lg'
            : 'text-neutral-700 hover:bg-neutral-100/80'
        }`}
      >
        <SoftIcon name="area" className="w-6 h-6 flex-shrink-0" />
        <span className="text-[15px] font-semibold">{t('search:map.landParcels', 'Land Parcels')}</span>
      </button>
    </div>
  );
};
