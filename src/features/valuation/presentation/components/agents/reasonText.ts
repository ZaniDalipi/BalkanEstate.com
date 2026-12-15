import type { TFunction } from 'i18next';
import type { ReasonCode } from '../../../domain/valuationV2Types';

/** A recommendation reason, from real data only, in the reader's language. */
export function reasonText(r: ReasonCode, t: TFunction): string {
  switch (r.code) {
    case 'SIMILAR_LISTINGS_NEARBY': return t('v2.agents.reasons.similar', '{{count}} similar properties listed nearby', { count: r.count });
    case 'VERIFIED_SALES_NEARBY': return t('v2.agents.reasons.sales', '{{count}} verified sales nearby', { count: r.count });
    case 'SERVES_AREA': return t('v2.agents.reasons.serves', 'Serves this area');
    case 'OFFICE_NEARBY': return t('v2.agents.reasons.office', 'Office {{km}} km away', { km: r.distanceKm });
    case 'SPEAKS_LANGUAGE': return t('v2.agents.reasons.language', 'Speaks your language');
    default: return '';
  }
}
