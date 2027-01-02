import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useQueryClient } from '@tanstack/react-query';
import { useAlert } from '@/context/AlertContext';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { myPlanKeys } from '@/src/shared/query/queryKeys';
import { useAskNow } from '@/src/features/usage/presentation/hooks/useAskNow';
import { getMyPlan } from '../../data/myPlanApi';
import { actionsFor, refusalFor, refusalFrom, type ListingRefusal, type RefusalAction } from '../../domain/listingRefusal';
import type { PostingRole } from '../../domain/plan';
import { useRefusalText } from './useRefusalText';

const LABELS: Record<RefusalAction, string> = {
  get_pro: 'Get Pro', request_more: 'Ask for more listings', post_private: 'Post as private seller', my_listings: 'My listings',
};

/**
 * Says there is no place left, with what helps, before sending or after the server refused.
 * `onPostPrivate` is for the listing form; without it nothing was typed and nothing can be posted another way.
 */
export function useListingRefusal(userId: string | undefined, onPostPrivate?: () => void) {
  const { t } = useTranslation(['myPlan']);
  const queryClient = useQueryClient();
  const { showWarning } = useAlert();
  const askNow = useAskNow();
  const textOf = useRefusalText();

  const show = useCallback((refusal: ListingRefusal) => {
    const { title, text, short } = textOf(refusal);
    const all = actionsFor(refusal);
    const actions = onPostPrivate ? all : all.filter((action) => action !== 'post_private');
    const message = onPostPrivate ? `${text}\n${t('myPlan:refusal.kept', 'What you entered is kept.')}` : actions.length < all.length ? short : text;
    const run: Record<RefusalAction, () => void> = {
      get_pro: () => navigate(paths.pricing()), request_more: () => { void askNow('listings'); }, post_private: () => onPostPrivate?.(), my_listings: () => navigate(paths.account('listings')),
    };
    showWarning(title, message, actions.map((action, index) => (
      { label: t(`myPlan:actions.${action}`, LABELS[action]), onClick: run[action], variant: index === 0 ? 'primary' as const : 'secondary' as const }
    )));
  }, [askNow, onPostPrivate, showWarning, t, textOf]);

  /** True when there is no place: the reason is shown. When the plan cannot be read, the server decides. */
  const refuseBefore = useCallback(async (role: PostingRole): Promise<boolean> => {
    if (!userId) return false;
    const plan = await queryClient.fetchQuery({ queryKey: myPlanKeys.mine(userId), queryFn: getMyPlan, staleTime: 0, retry: false }).catch(() => null);
    const refusal = plan && refusalFor(plan, role);
    if (refusal) show(refusal);
    return !!refusal;
  }, [queryClient, show, userId]);

  /** True when the error was such a refusal: the reason is shown. */
  const showRefused = useCallback((error: unknown): boolean => {
    const refusal = refusalFrom(error);
    if (!refusal) return false;
    void queryClient.invalidateQueries({ queryKey: myPlanKeys.all });
    show(refusal);
    return true;
  }, [queryClient, show]);

  return { refuseBefore, showRefused };
}
