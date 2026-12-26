import { useTranslation } from 'react-i18next';
import type { ValuationV2 } from '../../../domain/valuationV2Types';

const FACTOR: Record<string, string> = {
  HAS_PARKING: 'Has a parking space', LACKS_PARKING: 'No parking space', HAS_ELEVATOR: 'Building has an elevator',
  LACKS_ELEVATOR: 'No elevator', HAS_SEAVIEW: 'Sea view', LACKS_SEAVIEW: 'No sea view',
};
const LIMITATION: Record<string, string> = {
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

/** The codes behind a result in the reader's words, for the page and the printed report. */
export function useReasonLabels(v: ValuationV2) {
  const { t } = useTranslation('valuation');
  return {
    factors: [...v.factors.positive, ...v.factors.negative].map(({ code, effectPct }) => ({
      code, effectPct, label: t(`v2.factors.${code}`, FACTOR[code] ?? code), effect: pct(effectPct),
    })),
    limitations: v.limitations.map((code) => t(`v2.limitations.${code}`, LIMITATION[code] ?? code)),
    missing: v.missingInformation.map((code) => t(`v2.missing.${code}`, MISSING[code] ?? code)),
  };
}
