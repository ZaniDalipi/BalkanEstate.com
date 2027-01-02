import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import type { LimitName } from '../../domain/usage';

const NAMES: Record<LimitName, string> = {
  listings: 'Listings', agency_listings: "The agency's listings", saved_searches: 'Saved searches', ai_messages: 'AI messages', ai_insights: 'Neighborhood insights',
  image_descriptions: 'AI photo descriptions', room_styles: 'AI room styles', promotion_coupons: 'Promotion coupons',
};

/** What a limit is called in the language of the page. */
export function useLimitName(): (name: LimitName) => string {
  const { t } = useTranslation(['usage']);
  return useCallback((name) => t(`usage:names.${name}`, NAMES[name]), [t]);
}
