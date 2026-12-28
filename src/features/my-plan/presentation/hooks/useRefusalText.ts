import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import type { ListingRefusal } from '../../domain/listingRefusal';
import { REFUSAL_TEXTS, type RefusalText } from '../../domain/refusalText';
import { usePlanDate } from './usePlanDate';

/** Says why a listing cannot be posted, in the language of the page. */
export function useRefusalText(): (refusal: ListingRefusal) => RefusalText {
  const { t } = useTranslation(['myPlan']);
  const planDate = usePlanDate();
  return useCallback(({ code, limit, renewsAt }) => {
    const values = { limit, date: planDate(renewsAt) };
    const say = (part: keyof RefusalText): string => t(`myPlan:refusal.${code}.${part}`, { defaultValue: REFUSAL_TEXTS[code][part], ...values });
    return { title: say('title'), text: say('text'), short: say('short') };
  }, [t, planDate]);
}
