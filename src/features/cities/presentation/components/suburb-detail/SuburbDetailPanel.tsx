/**
 * SuburbDetailPanel
 *
 * Full-detail card for the selected neighbourhood: price summary, sourced
 * facts, 4 key metrics, estimated apartment prices, investment grade, demand,
 * property mix and highlights.
 */

import React from 'react';
import { useTranslation } from 'react-i18next';
import type { SuburbEntry } from '@/src/shared/types/suburb.types';
import { MapPinIcon } from '@/src/shared/icons';
import { investmentGrade, rankAccent } from '../../../domain/suburbProfile';
import NeighbourhoodFactsSection from './neighbourhoodFacts/NeighbourhoodFactsSection';
import SuburbDetailHeader from './SuburbDetailHeader';
import { SuburbKeyMetrics, SuburbPriceCard, SuburbPriceEstimates } from './SuburbPriceFigures';
import SuburbProfileDetails from './SuburbProfileDetails';

export interface SuburbDetailPanelProps {
  suburb: SuburbEntry | null;
  cityAvgPricePerSqm: number;
  onClose: () => void;
  onViewListings?: (suburb: SuburbEntry) => void;
  /** City and country of the map; with them the panel shows sourced neighbourhood facts. */
  city?: string;
  country?: string;
}

const SuburbDetailPanel: React.FC<SuburbDetailPanelProps> = ({
  suburb, cityAvgPricePerSqm, onClose, onViewListings, city, country,
}) => {
  const { t } = useTranslation();
  if (!suburb) return null;
  const { stats, name } = suburb;
  const grade = investmentGrade(stats.rentalYield, stats.demandScore, stats.priceGrowthYoY);

  return (
    <div className="bg-white rounded-xl shadow-lg border border-neutral-100 overflow-hidden flex flex-col">
      <div className="h-1 w-full flex-shrink-0" style={{ background: rankAccent(suburb.rank) }} />

      <div className="overflow-y-auto p-4 flex flex-col gap-4" style={{ maxHeight: 'clamp(340px, 60vh, 620px)' }}>
        <SuburbDetailHeader suburb={suburb} grade={grade} onClose={onClose} />
        <SuburbPriceCard stats={stats} cityAvgPricePerSqm={cityAvgPricePerSqm} />
        {city && country && <NeighbourhoodFactsSection city={city} country={country} name={name} />}
        <SuburbKeyMetrics stats={stats} />
        <SuburbPriceEstimates avgPricePerSqm={stats.avgPricePerSqm} />
        <SuburbProfileDetails stats={stats} grade={grade} />

        <button
          onClick={() => onViewListings?.(suburb)}
          className="w-full py-3 px-4 bg-primary text-white rounded-xl font-semibold text-sm flex items-center justify-center gap-2 hover:bg-primary-dark active:scale-[0.98] transition-all shadow-sm mt-1"
        >
          <MapPinIcon className="w-4 h-4 flex-shrink-0" />
          <span>{t('exploreCities:ui.suburbDetailPanel.viewListingsIn', 'View Listings in')} {name}</span>
          <svg className="w-4 h-4 ml-auto flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>
    </div>
  );
};

export default SuburbDetailPanel;
