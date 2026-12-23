import React from 'react';
import { useTranslation } from 'react-i18next';
import type { SuburbEntry } from '@/src/shared/types/suburb.types';
import { SoftIcon } from '@/src/shared/illustrations';
import type { PriceMode } from './useSuburbMapData';

/** Estimate / official price switch, shown when there is an official figure. */
export const PriceModeToggle: React.FC<{ mode: PriceMode; onChange: (m: PriceMode) => void; officialSource: string }> = ({
  mode, onChange, officialSource,
}) => {
  const { t } = useTranslation();
  return (
    <div className="absolute top-3 left-3 z-[1000] flex gap-1 bg-white/95 backdrop-blur-sm rounded-lg p-1 shadow border border-neutral-200 text-[11px] font-semibold">
      <button
        onClick={() => onChange('ai')}
        className={`px-2.5 py-1 rounded-md transition-colors ${mode === 'ai' ? 'bg-violet-600 text-white' : 'text-neutral-500 hover:text-neutral-700'}`}
      >
        {t('exploreCities:ui.citySuburbMap.estimate', 'Estimate')}
      </button>
      <button
        onClick={() => onChange('official')}
        className={`px-2.5 py-1 rounded-md transition-colors ${mode === 'official' ? 'bg-blue-600 text-white' : 'text-neutral-500 hover:text-neutral-700'}`}
      >
        {officialSource}
      </button>
    </div>
  );
};

/** Which shapes are on screen: OSM boundaries, OSM neighbourhoods, or the map's own. */
export const BoundaryBadge: React.FC<{ real: boolean; estimatedEdges: boolean }> = ({ real, estimatedEdges }) => {
  const { t } = useTranslation();
  return (
    <div className="absolute top-3 right-3 z-[1000]">
      <span
        className={`inline-flex items-center gap-0.5 text-[9px] font-bold px-2 py-1 rounded-full ${
          real ? 'bg-blue-100 text-blue-700' : 'bg-violet-100 text-violet-700'
        }`}
      >
        {real && <SoftIcon name="pin" className="w-3.5 h-3.5" />}
        {!real
          ? t('exploreCities:ui.citySuburbMap.approxDistricts', '◇ Approx. districts')
          : estimatedEdges
            ? t('exploreCities:ui.citySuburbMap.osmNeighbourhoods', 'OSM neighbourhoods')
            : t('exploreCities:ui.citySuburbMap.osmBoundaries', 'OSM boundaries')}
      </span>
    </div>
  );
};

export const SelectedSuburbBadge: React.FC<{ suburb: SuburbEntry }> = ({ suburb }) => (
  <div className="absolute bottom-4 right-4 z-[1000] bg-white/95 backdrop-blur-sm rounded-xl px-3 py-2 shadow border border-neutral-200 pointer-events-none">
    <p className="text-xs font-bold text-neutral-900">{suburb.name}</p>
    <p className="text-[11px] text-orange-600 font-semibold">€{suburb.stats.avgPricePerSqm.toLocaleString()}/m²</p>
  </div>
);
