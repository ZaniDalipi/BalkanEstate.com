import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import { MARKET_REFERENCE_COUNTRIES, MARKET_DATA_YEAR } from '../../domain/marketReference';
import { useMarketReference } from '../hooks/useMarketReference';
import SourceToggle from './marketReference/SourceToggle';
import BenchmarkFigure from './marketReference/BenchmarkFigure';
import SourceAttribution from './marketReference/SourceAttribution';

interface MarketReferencePanelProps {
  /** Pre-select a country by ISO code (e.g. from a valuation). */
  initialCountryCode?: string;
  /** Free-text country name to resolve when a code isn't available. */
  countryName?: string;
  /** Optional city to look up in our marketplace data (defaults to the capital). */
  city?: string;
  /** A property's implied EUR/m², shown as a comparison against the benchmark. */
  comparePricePerSqm?: number;
  /** Compact styling when embedded inside the result view. */
  embedded?: boolean;
}

/**
 * Lets a user compare the market €/m² for a country from two switchable sources:
 * official national statistics (curated + backend official figure) vs. live
 * BalkanEstate marketplace listings. Optionally benchmarks a property's own
 * €/m² against the selected source.
 */
const MarketReferencePanel: React.FC<MarketReferencePanelProps> = ({ embedded = false, ...options }) => {
  const { t } = useTranslation(['valuation', 'common']);
  const market = useMarketReference(options);

  return (
    <div className={`bg-white rounded-2xl border border-neutral-200 overflow-hidden ${embedded ? '' : 'shadow-lg'}`}>
      {/* Header */}
      <div className="px-5 py-4 bg-gradient-to-r from-primary/[0.07] to-transparent border-b border-neutral-100">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <SoftIcon name="chart" className="w-9 h-9 flex-shrink-0" />
            <div>
              <h3 className="text-sm font-bold text-neutral-800 leading-tight">{t('valuation:marketReference.title', 'Market price reference')}</h3>
              <p className="text-[11px] text-neutral-500">{t('valuation:marketReference.subtitle', 'Compare €/m² by data source')}</p>
            </div>
          </div>
          <SourceToggle source={market.source} onChange={market.setSource} />
        </div>
      </div>

      <div className="p-5 space-y-4">
        {/* Country selector */}
        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-wide text-neutral-500 mb-1.5">
            {t('valuation:marketReference.country', 'Country')}
          </label>
          <select
            value={market.countryCode}
            onChange={(e) => market.setCountryCode(e.target.value)}
            className="w-full px-3 py-2.5 bg-neutral-50 border border-neutral-200 rounded-xl text-sm text-neutral-800 font-medium focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors"
          >
            {MARKET_REFERENCE_COUNTRIES.map((c) => (
              <option key={c.code} value={c.code}>{c.name}</option>
            ))}
          </select>
        </div>

        <BenchmarkFigure {...market} comparePricePerSqm={options.comparePricePerSqm} />
        <SourceAttribution source={market.source} official={market.official} />

        <p className="text-[10px] text-neutral-400 leading-relaxed">
          {t('valuation:marketReference.disclaimer', 'Benchmarks are indicative EUR/m² reference points for {{year}}, not an appraisal. Local prices vary by neighbourhood, condition and floor.', { year: MARKET_DATA_YEAR })}
        </p>
      </div>
    </div>
  );
};

export default MarketReferencePanel;
