import type { PromoDuration } from '../../../domain/pricingTypes';
import type { PricingT } from './pricingT';

/** The 7 / 30 / 90 day choices of listing promotions and special offers. */
export const promoDurationOptions = (t: PricingT): { value: PromoDuration; label: string }[] => [
  { value: 7, label: t('pricing:duration.7days', '7 days') },
  { value: 30, label: t('pricing:duration.30days', '30 days') },
  { value: 90, label: t('pricing:duration.90days', '90 days') },
];
