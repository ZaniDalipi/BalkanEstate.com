import { DateInput } from '@/src/shared/components/forms/DateInput';
import React, { useEffect, useId, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useProducts } from '../../hooks/useAdminData';
import type { UserPlanForm } from '../../hooks/useUserPlanForm';
import { PlanSelect } from './PlanSelect';
import { PlanStateBadge } from './PlanStateBadge';
import { dayOf, fieldOf } from './planForm';
import { usePlanMessage } from './usePlanMessage';

const DATE_FIELD = 'w-full min-h-[44px] px-3 py-2 border border-gray-300 rounded-lg text-base sm:text-sm';
const BUTTON = 'flex-1 min-h-[44px] px-3 py-2 text-white text-sm rounded-lg font-medium disabled:opacity-40';

/** Gives a user a plan, changes its dates or ends it. Working at once on the user's own account. */
export const UserPlanPanel: React.FC<{ form: UserPlanForm; source?: string }> = ({ form, source }) => {
  const { t } = useTranslation('admin');
  const { data: products = [], isLoading, isError, refetch } = useProducts();
  const id = useId();
  const message = usePlanMessage(form.result);
  const failed = form.result?.ok === false ? form.result : null;
  const badField = failed?.problem ? fieldOf(failed.problem) : null;
  const errorFor = (field: string) => (badField === field ? `${id}-message` : undefined);
  const hasPlan = form.state !== 'none';
  const messageRef = useRef<HTMLParagraphElement>(null);
  // "Save changes" sits below the scrolling part: bring the reason into view
  useEffect(() => { if (failed) messageRef.current?.scrollIntoView?.({ block: 'nearest' }); }, [failed]);
  const runs = form.state === 'active';

  return (
    <section aria-labelledby={`${id}-title`} className="border border-gray-200 rounded-lg p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 id={`${id}-title`} className="text-sm font-semibold text-gray-700">{t('userDetail.subscriptionSection')}</h4>
        <PlanStateBadge state={form.state} />
      </div>
      {form.state === 'unfinished' && (
        <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">
          {t('userPlan.unfinishedHint', 'The account names this plan but does not have it. Press “Activate” to switch it on.')}
        </p>
      )}

      <PlanSelect
        value={form.draft.plan} onChange={(plan) => form.choosePlan(plan, products)} products={products}
        isLoading={isLoading} onRetry={isError ? () => void refetch() : undefined} describedBy={errorFor('plan')}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label htmlFor={`${id}-start`} className="block text-xs font-medium text-gray-600 mb-1">{t('admin:ui.userManagerDetail.startDate', 'Start Date')}</label>
          <DateInput
            id={`${id}-start`} value={form.draft.start} max={dayOf(new Date())} className={DATE_FIELD}
            aria-invalid={badField === 'start'} aria-describedby={errorFor('start')} onChange={(start) => form.edit({ start })}
          />
        </div>
        <div>
          <label htmlFor={`${id}-expires`} className="block text-xs font-medium text-gray-600 mb-1">{t('admin:ui.userManagerDetail.expirationDate', 'Expiration Date')}</label>
          <DateInput
            id={`${id}-expires`} value={form.draft.expires} min={dayOf(new Date())} className={DATE_FIELD}
            aria-invalid={badField === 'expires'} aria-describedby={errorFor('expires')} onChange={(expires) => form.edit({ expires })}
          />
        </div>
      </div>

      {message && (
        <p ref={messageRef} id={`${id}-message`} role={failed ? 'alert' : 'status'} className={`rounded-lg px-3 py-2 text-sm ${failed ? 'bg-red-50 text-red-800' : 'bg-green-50 text-green-800'}`}>
          {message}
        </p>
      )}
      {source && hasPlan && (
        <p className="text-xs text-gray-500">{t('admin:ui.userManagerDetail.source2', 'Source:')} <span className="capitalize">{source}</span></p>
      )}

      <div className="flex flex-wrap gap-2 pt-1">
        <button type="button" onClick={() => void form.save()} disabled={form.isSaving} className={`${BUTTON} ${runs ? 'bg-blue-600 hover:bg-blue-700' : 'bg-green-600 hover:bg-green-700'}`}>
          {form.isSaving ? t('userPlan.saving', 'Saving…')
            : runs ? t('userPlan.update', 'Update plan') : t('admin:ui.userManagerDetail.activateSubscription', 'Activate Subscription')}
        </button>
        {hasPlan && (
          <button type="button" onClick={() => void form.end()} disabled={form.isSaving} className={`${BUTTON} bg-red-600 hover:bg-red-700`}>
            {t('admin:ui.userManagerDetail.deactivate', 'Deactivate')}
          </button>
        )}
      </div>
    </section>
  );
};
