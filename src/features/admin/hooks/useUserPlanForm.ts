import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { getUserInvalidationKeys } from '@/src/shared/query/queryKeys';
import { changeUserPlan, type UserPlanChange } from '../api/userPlanApi';
import {
  draftOf, endOfDay, isSameDraft, planStateOf, problemWith, usualExpiry,
  type PlanDraft, type PlanHolder, type PlanProblem, type PlanProduct,
} from '../components/plans/planForm';

export type PlanFormUser = PlanHolder & { _id: string };
export type PlanResult = { ok: true; done: 'given' | 'ended' } | { ok: false; problem?: PlanProblem; message?: string };

/**
 * The plan part of the user editor. It is held next to the rest of the editor,
 * so "Save changes" saves a chosen plan as well instead of dropping it.
 */
export function useUserPlanForm(user: PlanFormUser | null) {
  const queryClient = useQueryClient();
  const [saved, setSaved] = useState<PlanHolder | null>(user);
  const [draft, setDraft] = useState<PlanDraft>(() => draftOf(user));
  const [result, setResult] = useState<PlanResult | null>(null);

  // Another person, or the same one opened again
  useEffect(() => {
    setSaved(user);
    setDraft(draftOf(user));
    setResult(null);
  }, [user]);

  const mutation = useMutation({
    mutationFn: ({ userId, change }: { userId: string; change: UserPlanChange }) => changeUserPlan(userId, change),
    onSuccess: () => { getUserInvalidationKeys().forEach((queryKey) => void queryClient.invalidateQueries({ queryKey })); },
  });

  const finish = (next: PlanResult): PlanResult => { setResult(next); return next; };
  const refused = (error: unknown): PlanResult =>
    finish({ ok: false, message: error instanceof Error && error.message ? error.message : undefined });

  const edit = (change: Partial<PlanDraft>): void => {
    setResult(null);
    setDraft((current) => ({ ...current, ...change }));
  };

  const choosePlan = (plan: string, products: readonly PlanProduct[]): void => {
    const period = products.find((product) => product.productId === plan)?.billingPeriod;
    const stillRuns = draft.expires !== '' && endOfDay(draft.expires) > new Date().toISOString();
    edit({ plan, ...(plan && !stillRuns ? { start: '', expires: usualExpiry(period) } : {}) });
  };

  const save = async (): Promise<PlanResult> => {
    if (!user) return { ok: false };
    const problem = problemWith(draft);
    if (problem) return finish({ ok: false, problem });
    const expiresAt = endOfDay(draft.expires);
    const startedAt = draft.start ? new Date(draft.start).toISOString() : undefined;
    try {
      const answer = await mutation.mutateAsync({
        userId: user._id,
        change: { isSubscribed: true, subscriptionPlan: draft.plan, subscriptionStartedAt: startedAt, subscriptionExpiresAt: expiresAt, reason: 'Set in the user editor' },
      });
      const now: PlanHolder = {
        isSubscribed: true, subscriptionPlan: draft.plan, subscriptionExpiresAt: expiresAt,
        subscriptionStartedAt: startedAt ?? new Date().toISOString(), subscription: { tier: answer.plan?.tier },
      };
      setSaved(now);
      setDraft(draftOf(now));
      return finish({ ok: true, done: 'given' });
    } catch (error) {
      return refused(error);
    }
  };

  const end = async (): Promise<PlanResult> => {
    if (!user) return { ok: false };
    try {
      await mutation.mutateAsync({ userId: user._id, change: { isSubscribed: false, reason: 'Ended in the user editor' } });
      setSaved({ isSubscribed: false });
      setDraft(draftOf(null));
      return finish({ ok: true, done: 'ended' });
    } catch (error) {
      return refused(error);
    }
  };

  return {
    draft, result, edit, choosePlan, save, end,
    state: planStateOf(saved),
    isDirty: !isSameDraft(draft, draftOf(saved)),
    isSaving: mutation.isPending,
  };
}

export type UserPlanForm = ReturnType<typeof useUserPlanForm>;
