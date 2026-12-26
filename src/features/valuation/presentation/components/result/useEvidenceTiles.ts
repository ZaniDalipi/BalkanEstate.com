import { useTranslation } from 'react-i18next';
import type { EvidenceCategory, ValuationV2 } from '../../../domain/valuationV2Types';
import { useFormat } from './useFormat';

export const CATEGORY_LABELS: Record<EvidenceCategory, string> = {
  VERIFIED_TRANSACTION: 'Verified sale', AUTHORIZED_TRANSACTION: 'Authorised sale record', AGENCY_CONFIRMED_TRANSACTION: 'Agency-confirmed sale',
  ACTIVE_LISTING: 'Asking price (active listing)', HISTORICAL_LISTING: 'Asking price (past listing)', OFFICIAL_MARKET_INDEX: 'Official index', REGIONAL_REFERENCE: 'Regional reference',
};
const AREA_LABELS: Record<string, string> = {
  building: 'Same building', neighbourhood: 'Neighbourhood', 'similar-segment': 'Similar homes in the city', city: 'Whole city',
};
const radiusText = (m: number) => (m < 1000 ? `${m} m` : `${(m / 1000).toFixed(1)} km`);

/** The evidence behind a result as label and figure, for the page and the printed report. */
export function useEvidenceTiles(v: ValuationV2): [label: string, value: string][] {
  const { t } = useTranslation('valuation');
  const f = useFormat();
  const e = v.evidence;
  return [
    [t('v2.evidence.comparables', 'Independent comparables'), String(e.independentCount)],
    [t('v2.evidence.sales', 'Share from verified sales'), `${Math.round(e.transactionShare * 100)}%`],
    [t('v2.evidence.radius', 'Search area'), e.searchRadiusM ? radiusText(e.searchRadiusM)
      : e.ringReached && AREA_LABELS[e.ringReached] ? t(`v2.evidence.area.${e.ringReached}`, AREA_LABELS[e.ringReached]) : '—'],
    [t('v2.evidence.mainSource', 'Main source'), e.dominantCategory ? t(`v2.categories.${e.dominantCategory}`, CATEGORY_LABELS[e.dominantCategory]) : '—'],
    [t('v2.evidence.period', 'Evidence dates'), e.oldestObservation ? `${f.date(e.oldestObservation)} – ${f.date(e.newestObservation)}` : '—'],
  ];
}
