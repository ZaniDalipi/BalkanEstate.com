import type { AgencyDuration } from '../../../domain/pricingTypes';
import type { PricingT } from '../shared/pricingT';

export const agencyDurationOptions = (t: PricingT): { value: AgencyDuration; label: string }[] => [
  { value: 7, label: t('pricing:agencyDuration.1week', '1 Week') },
  { value: 14, label: t('pricing:agencyDuration.2weeks', '2 Weeks') },
  { value: 28, label: t('pricing:agencyDuration.4weeks', '4 Weeks') },
  { value: 90, label: t('pricing:agencyDuration.90days', '90 Days') },
];
