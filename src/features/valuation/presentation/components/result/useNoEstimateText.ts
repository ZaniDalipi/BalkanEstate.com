import { useTranslation } from 'react-i18next';
import type { ValuationStatus } from '../../../domain/valuationV2Types';

/** Why there is no figure, in words. */
export function useNoEstimateText(status: ValuationStatus): { title: string; text: string } {
  const { t } = useTranslation('valuation');
  return status === 'UNSUPPORTED_PROPERTY_TYPE'
    ? {
      title: t('v2.none.unsupportedTitle', 'Automated valuation is not available for this property type yet'),
      text: t('v2.none.unsupported', 'Properties like this are valued on their income, zoning or use, and we do not have reliable evidence for that here. A local property professional can assess it properly.'),
    }
    : {
      title: t('v2.none.title', 'Not enough reliable market information'),
      text: t('v2.none.insufficient', "We don't have enough reliable market information for an accurate automated estimate in this location yet. A local property professional can help you understand your property's potential market value."),
    };
}
