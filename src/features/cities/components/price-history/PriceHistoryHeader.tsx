import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';

export interface PriceHistoryHeaderProps {
  city: string;
  dataSource: 'bis' | 'estimated';
  yoy: number | null;
  fiveYear: number | null;
  latestPrice: number;
}

const formatChange = (value: number | null) => (value == null ? '—' : `${value >= 0 ? '+' : ''}${value}%`);
const changeColour = (value: number | null) =>
  value == null ? 'text-neutral-400' : value >= 0 ? 'text-green-600' : 'text-red-500';

const StatTile: React.FC<{ label: string; children: React.ReactNode; primary?: boolean }> = ({ label, children, primary }) => (
  <div className={`px-3 py-1.5 rounded-lg border ${primary ? 'bg-primary/5 border-primary/20' : 'bg-neutral-50 border-neutral-200'}`}>
    <p className={`text-[10px] uppercase tracking-wider font-semibold ${primary ? 'text-primary/70' : 'text-neutral-400'}`}>{label}</p>
    {children}
  </div>
);

/** Title, source line and the year-on-year / five-year / current tiles. */
const PriceHistoryHeader: React.FC<PriceHistoryHeaderProps> = ({ city, dataSource, yoy, fiveYear, latestPrice }) => {
  const { t } = useTranslation();
  const p = 'exploreCities:ui.priceHistoryChart';

  return (
    <div className="flex flex-wrap items-end justify-between gap-3 mb-4">
      <div>
        <h3 className="text-lg font-bold text-neutral-900 flex items-center gap-2">
          <SoftIcon name="chart" className="w-6 h-6 flex-shrink-0" />
          {t(`${p}.n8YearPriceHistory`, '8-Year Price History')}
        </h3>
        <p className="text-xs text-neutral-500 mt-0.5">
          {t(`${p}.quarterlyMFor`, 'Quarterly €/m² for')} {city} —{' '}
          {dataSource === 'bis'
            ? t(`${p}.bisResidentialPropertyPriceIndex`, 'BIS Residential Property Price Index')
            : t(`${p}.estimatedFromRegionalData`, 'estimated from regional data')}
        </p>
      </div>
      <div className="flex gap-2">
        <StatTile label={t(`${p}.yoy`, 'YoY')}>
          <p className={`text-sm font-black flex items-center gap-1 ${changeColour(yoy)}`}>
            {yoy != null && <SoftIcon name={yoy >= 0 ? 'trendUp' : 'trendDown'} className="w-4 h-4" />}
            {formatChange(yoy)}
          </p>
        </StatTile>
        <StatTile label={t(`${p}.n5Year`, '5-Year')}>
          <p className={`text-sm font-black ${changeColour(fiveYear)}`}>{formatChange(fiveYear)}</p>
        </StatTile>
        <StatTile label={t(`${p}.current`, 'Current')} primary>
          <p className="text-sm font-black text-primary">€{latestPrice.toLocaleString()}/m²</p>
        </StatTile>
      </div>
    </div>
  );
};

export default PriceHistoryHeader;
