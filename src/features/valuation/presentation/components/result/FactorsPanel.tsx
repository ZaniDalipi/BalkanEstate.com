import React from 'react';
import { useTranslation } from 'react-i18next';
import type { ValuationV2 } from '../../../domain/valuationV2Types';
import { GLASS_CARD } from '../styles';

const FACTOR: Record<string, string> = {
  HAS_PARKING: 'Has a parking space', LACKS_PARKING: 'No parking space', HAS_ELEVATOR: 'Building has an elevator',
  LACKS_ELEVATOR: 'No elevator', HAS_SEAVIEW: 'Sea view', LACKS_SEAVIEW: 'No sea view',
};
export const LIMITATION: Record<string, string> = {
  ASKING_PRICES_ONLY: 'Based on asking prices, which are usually above final sale prices.',
  NO_VERIFIED_TRANSACTIONS: 'No verified sales were available nearby.',
  APPROXIMATE_LOCATION: 'The location is approximate, so the search area is wider.',
  SEGMENT_CROSSED: 'Some comparables are in a different micro-market (for example away from the waterfront).',
  WIDE_SEARCH_RADIUS: 'We had to search a wide area to find enough comparables.',
  HIGH_PRICE_DISPERSION: 'Prices of the comparables vary a lot.',
  SINGLE_SOURCE_CAPPED: 'Many comparables came from one source, so their influence was limited.',
  ADJUSTMENT_NOT_SUPPORTED_BY_EVIDENCE: 'Some features could not be priced because local evidence was too thin.',
  NO_TIME_ADJUSTMENT: 'Older prices were not adjusted for market changes; recent ones weigh more.',
  RANGE_NOT_CALIBRATED: 'The range has not yet been checked against real sale outcomes.',
  FEW_COMPARABLES: 'Only a few comparable properties were found.',
};
const MISSING: Record<string, string> = {
  yearBuilt: 'Year built', condition: 'Condition', floor: 'Floor', hasElevator: 'Elevator', hasParking: 'Parking',
  views: 'Views', landAreaSqm: 'Plot area', bedrooms: 'Bedrooms',
};

const pct = (n: number) => `${n > 0 ? '+' : ''}${n.toFixed(1)}%`;

/** Why the figure is what it is: measured factors, honest limitations, what would sharpen it. */
export const FactorsPanel: React.FC<{ valuation: ValuationV2 }> = ({ valuation: v }) => {
  const { t } = useTranslation('valuation');
  const factors = [...v.factors.positive, ...v.factors.negative];
  return (
    <section className={`${GLASS_CARD} space-y-5 p-5 sm:p-6`} aria-labelledby="v2-why-title">
      <h3 id="v2-why-title" className="text-base font-bold text-neutral-900">{t('v2.why.title', 'How we reached this')}</h3>
      <p className="text-sm leading-relaxed text-neutral-700">
        {t('v2.why.method', 'We compared your property with similar properties nearby, giving more weight to those that are closer, more similar in type and size, more reliable as evidence and more recent. Unusual prices were checked and limited, not silently dropped.')}
      </p>
      {factors.length > 0 && (
        <div>
          <h4 className="text-sm font-semibold text-neutral-800">{t('v2.why.factors', 'Features measured in this local market')}</h4>
          <ul className="mt-2 space-y-1.5">
            {factors.map((f) => (
              <li key={f.code} className="flex justify-between gap-3 text-sm">
                <span className="text-neutral-700">{t(`v2.factors.${f.code}`, FACTOR[f.code] ?? f.code)}</span>
                <span className={`font-semibold tabular-nums ${f.effectPct >= 0 ? 'text-emerald-700' : 'text-amber-700'}`}>{pct(f.effectPct)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {v.limitations.length > 0 && (
        <div>
          <h4 className="text-sm font-semibold text-neutral-800">{t('v2.why.limitations', 'Limitations')}</h4>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-neutral-700">
            {v.limitations.map((c) => <li key={c}>{t(`v2.limitations.${c}`, LIMITATION[c] ?? c)}</li>)}
          </ul>
        </div>
      )}
      {v.missingInformation.length > 0 && (
        <div className="rounded-2xl bg-sky-50/70 p-4 ring-1 ring-sky-100">
          <h4 className="text-sm font-semibold text-sky-900">{t('v2.why.missing', 'Adding these could make the estimate more precise')}</h4>
          <p className="mt-1 text-sm text-sky-900/80">{v.missingInformation.map((m) => t(`v2.missing.${m}`, MISSING[m] ?? m)).join(' · ')}</p>
        </div>
      )}
    </section>
  );
};
