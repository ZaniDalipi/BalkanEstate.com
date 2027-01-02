import { toIntlLocale } from '@/src/shared/utils/intlLocale';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import type { NeighbourhoodFacts } from '@/src/shared/types/suburb.types';
import { populationDensity } from '../../utils/neighbourhoodFacts';

/** Population (with its source) and area of the drawn shape. */
const NeighbourhoodKeyFacts: React.FC<{ facts: NeighbourhoodFacts }> = ({ facts }) => {
  const { t, i18n } = useTranslation();
  const fmt = (n: number, digits = 0) =>
    n.toLocaleString(toIntlLocale(i18n.language), { maximumFractionDigits: digits });
  const density = populationDensity(facts);

  return (
    <div className="grid grid-cols-2 gap-2">
      <div className="bg-neutral-50 rounded-lg p-2">
        <div className="flex items-center gap-1 text-[10px] text-neutral-500">
          <SoftIcon name="users" className="w-3.5 h-3.5" />
          {t('exploreCities:ui.neighbourhoodFacts.population', 'Population')}
        </div>
        <p className="text-sm font-bold text-neutral-900">
          {facts.population != null ? fmt(facts.population) : '—'}
        </p>
        {facts.populationSource && (
          <p className="text-[9px] text-neutral-400">
            {facts.populationSource === 'osm' ? 'OpenStreetMap' : 'Wikidata'}
            {density != null && ` · ${fmt(density)}/km²`}
          </p>
        )}
      </div>
      <div className="bg-neutral-50 rounded-lg p-2">
        <div className="flex items-center gap-1 text-[10px] text-neutral-500">
          <SoftIcon name="area" className="w-3.5 h-3.5" />
          {t('exploreCities:ui.neighbourhoodFacts.area', 'Area')}
        </div>
        <p className="text-sm font-bold text-neutral-900">
          {facts.areaIsEstimated ? '≈ ' : ''}{fmt(facts.areaKm2, 2)} km²
        </p>
        {facts.areaIsEstimated && (
          <p className="text-[9px] text-neutral-400">
            {t('exploreCities:ui.neighbourhoodFacts.estimatedOutline', 'Estimated outline')}
          </p>
        )}
      </div>
    </div>
  );
};

export default NeighbourhoodKeyFacts;
