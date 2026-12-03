import React from 'react';
import { useTranslation } from 'react-i18next';
import { formatEurPerSqm, type MarketSource } from '../../../domain/marketReference';
import ComparisonRow from './ComparisonRow';

interface BenchmarkFigureProps {
  source: MarketSource;
  lookupCity: string;
  isLoading: boolean;
  hasListings: boolean;
  activeValue: number;
  comparePricePerSqm?: number;
  difference: { pct: number; isAbove: boolean } | null;
}

/** The benchmark €/m², and how a property compares with it when one is given. */
const BenchmarkFigure: React.FC<BenchmarkFigureProps> = ({
  source, lookupCity, isLoading, hasListings, activeValue, comparePricePerSqm, difference,
}) => {
  const { t } = useTranslation(['valuation', 'common']);
  const max = Math.max(comparePricePerSqm ?? 0, activeValue);
  return (
    <div className="rounded-2xl bg-gradient-to-br from-primary/[0.06] to-violet-500/[0.04] border border-primary/10 p-5 text-center">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-neutral-500">
        {source === 'official'
          ? t('valuation:marketReference.avgOfficial', 'Average price · official')
          : t('valuation:marketReference.avgListings', 'Average price · our listings')}
        {' · '}{lookupCity}
      </p>

      {source === 'listings' && !hasListings && !isLoading ? (
        <div className="mt-3">
          <p className="text-sm font-semibold text-neutral-500">{t('valuation:marketReference.noListings', 'No marketplace data yet for this area')}</p>
          <p className="text-[11px] text-neutral-400 mt-1">{t('valuation:marketReference.noListingsHint', 'Switch to official statistics for a reference figure.')}</p>
        </div>
      ) : isLoading && source === 'listings' ? (
        <div className="mt-3 h-9 flex items-center justify-center">
          <span className="text-sm text-neutral-400">{t('common:loading', 'Loading…')}</span>
        </div>
      ) : (
        <>
          <p className="text-3xl sm:text-4xl font-extrabold bg-gradient-to-r from-primary via-violet-500 to-primary bg-clip-text text-transparent mt-1 tabular-nums">
            {formatEurPerSqm(activeValue)}
            <span className="text-base font-bold text-neutral-400">/m²</span>
          </p>

          {/* Comparison bars against a property */}
          {difference && comparePricePerSqm !== undefined && (
            <div className="mt-4 text-left space-y-2.5">
              <ComparisonRow
                label={t('valuation:marketReference.thisProperty', 'This property')}
                value={comparePricePerSqm}
                max={max}
                color="#0252CD"
              />
              <ComparisonRow
                label={source === 'official' ? t('valuation:marketReference.marketOfficial', 'Market (official)') : t('valuation:marketReference.marketListings', 'Market (listings)')}
                value={activeValue}
                max={max}
                color="#F59E0B"
              />
              <p className={`text-xs font-semibold text-center pt-1 ${difference.isAbove ? 'text-amber-600' : 'text-green-600'}`}>
                {difference.isAbove
                  ? t('valuation:marketReference.aboveMarket', '{{pct}}% above the market benchmark', { pct: Math.abs(difference.pct).toFixed(0) })
                  : t('valuation:marketReference.belowMarket', '{{pct}}% below the market benchmark', { pct: Math.abs(difference.pct).toFixed(0) })}
              </p>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default BenchmarkFigure;
