import React from 'react';
import { useTranslation } from 'react-i18next';
import type { CityMarketData } from '@/src/shared/types';
import { SoftIcon } from '@/src/shared/illustrations';
import { MapPinIcon } from '@/src/shared/icons';
import { demandBand, investmentBand, type Band } from '../../../domain/cityMetrics';

const ScoreRow: React.FC<{ label: React.ReactNode; score: number; band: Band }> = ({ label, score, band }) => {
  const { t } = useTranslation(['exploreCities']);
  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-xs font-medium text-neutral-600 flex items-center gap-1.5">{label}</span>
        <span className={`text-xs font-bold ${band.color} px-2 py-0.5 rounded-full bg-white border border-current/15`}>
          {t(band.labelKey, band.labelDefault)}
        </span>
      </div>
      <div className="w-full h-2 bg-neutral-100 rounded-full overflow-hidden">
        <div className={`h-full rounded-full ${band.barColor} transition-all duration-500`} style={{ width: `${score}%` }} />
      </div>
    </div>
  );
};

interface Props {
  city: CityMarketData;
  onViewListings: (event: React.MouseEvent, city: CityMarketData) => void;
}

/** Demand and investment bars, up to three neighbourhoods and insights, and the map button. */
const CityCardDetails: React.FC<Props> = ({ city, onViewListings }) => {
  const { t } = useTranslation(['exploreCities']);
  return (
    <>
      <div className="space-y-3 mb-4">
        <ScoreRow
          label={<><SoftIcon name="flame" className="w-4 h-4" />{t('cityCard.demand')}</>}
          score={city.demandScore}
          band={demandBand(city.demandScore)}
        />
        <ScoreRow label={t('cityCard.investment')} score={city.investmentScore} band={investmentBand(city.investmentScore)} />
      </div>

      {city.topNeighborhoods && city.topNeighborhoods.length > 0 && (
        <div className="border-t border-neutral-100 pt-3 mb-3">
          <h4 className="text-[10px] font-semibold text-neutral-400 uppercase tracking-wider mb-2 flex items-center gap-1">
            <SoftIcon name="building" className="w-4 h-4" />
            {t('sections.topNeighborhoods')}
          </h4>
          <div className="flex flex-wrap gap-1.5">
            {city.topNeighborhoods.slice(0, 3).map((neighborhood, idx) => (
              <span key={idx} className="inline-block bg-primary/5 text-primary text-xs px-2 py-1 rounded-md font-medium">
                {neighborhood}
              </span>
            ))}
          </div>
        </div>
      )}

      {city.highlights && city.highlights.length > 0 && (
        <div className="border-t border-neutral-100 pt-3">
          <h4 className="text-[10px] font-semibold text-neutral-400 uppercase tracking-wider mb-2 flex items-center gap-1">
            <SoftIcon name="chart" className="w-4 h-4" />
            {t('sections.marketInsights')}
          </h4>
          <ul className="space-y-1.5">
            {city.highlights.slice(0, 3).map((highlight, idx) => (
              <li key={idx} className="text-xs text-neutral-600 flex items-start gap-2">
                <span className="text-primary mt-0.5 font-bold text-[10px]">●</span>
                <span className="flex-1 leading-relaxed">{highlight}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-4 pt-3 border-t border-neutral-100">
        <button
          onClick={event => onViewListings(event, city)}
          className="w-full py-2.5 px-4 bg-primary text-white rounded-lg font-semibold text-sm flex items-center justify-center gap-2 hover:bg-primary-dark transition-colors shadow-md"
        >
          <MapPinIcon className="w-4 h-4" />
          <span>{t('footer.viewListings', 'View Listings on Map')}</span>
          <svg className="w-4 h-4 transform group-hover:translate-x-1 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>
    </>
  );
};

export default CityCardDetails;
