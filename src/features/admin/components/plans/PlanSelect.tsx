import React, { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { planOptions, type PlanProduct } from './planForm';

interface PlanSelectProps {
  value: string;
  onChange: (plan: string) => void;
  products: readonly PlanProduct[];
  isLoading?: boolean;
  /** Set when the plans could not be loaded. */
  onRetry?: () => void;
  /** The id of the message about this field, when there is one. */
  describedBy?: string;
}

/** Picks a user's plan from the ones under Pricing. A plan missing there is shown by its id, never as "no plan". */
export const PlanSelect: React.FC<PlanSelectProps> = ({ value, onChange, products, isLoading, onRetry, describedBy }) => {
  const { t } = useTranslation('admin');
  const id = useId();
  const options = planOptions(products);
  const isUnlisted = value !== '' && !options.some((plan) => plan.id === value);

  return (
    <div>
      <label htmlFor={id} className="block text-xs font-medium text-gray-600 mb-1">
        {t('admin:ui.userManagerDetail.plan', 'Plan')}
      </label>
      {isLoading ? (
        <div role="status" aria-label={t('userPlan.loading', 'Loading plans')} className="h-11 rounded-lg bg-gray-200 animate-shimmer motion-reduce:animate-none" />
      ) : (
        <select
          id={id}
          value={value}
          aria-invalid={!!describedBy}
          aria-describedby={describedBy}
          onChange={(e) => onChange(e.target.value)}
          className="w-full min-h-[44px] px-3 py-2 border border-gray-300 rounded-lg text-base sm:text-sm animate-fade-in motion-reduce:animate-none"
        >
          <option value="">{t('admin:ui.userManagerDetail.selectPlan', '— Select Plan —')}</option>
          {options.map((plan) => <option key={plan.id} value={plan.id}>{plan.label}</option>)}
          {isUnlisted && <option value={value}>{value}</option>}
        </select>
      )}
      {onRetry && (
        <p role="alert" className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-red-700">
          {t('userPlan.loadFailed', 'The plans could not be loaded.')}
          <button type="button" onClick={onRetry} className="min-h-[44px] px-2 font-semibold underline">
            {t('userPlan.retry', 'Try again')}
          </button>
        </p>
      )}
      {!isLoading && !onRetry && options.length === 0 && (
        <p className="mt-1 text-xs text-amber-700">{t('userPlan.noPlans', 'There are no active plans. Add or switch on a plan under Pricing first.')}</p>
      )}
    </div>
  );
};
