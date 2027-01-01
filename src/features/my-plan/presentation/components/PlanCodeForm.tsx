import React, { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import { Button } from '@/src/shared/components/ui/Button';
import type { PlanCodeError } from '../../domain/planCode';
import { usePlanCode } from '../hooks/usePlanCode';
import { usePlanDate } from '../hooks/usePlanDate';

const ERRORS: Record<PlanCodeError, string> = {
  empty: 'Enter the code from your email.',
  format: 'A code has only letters, numbers and dashes. Check it and try again.',
  CODE_INVALID: 'We do not know this code, or it does not work any more. Check it and try again.',
  CODE_USED_UP: 'This code has already been used.',
  CODE_OTHER_ACCOUNT: 'This code belongs to another account.',
  CODE_NEEDS_PLAN: 'This is a discount code. Choose a plan first and enter it there.',
  CODE_NOT_FULL: 'This code does not cover the whole price of its plan. Write to us and we will help.',
  ALREADY_SUBSCRIBED: 'You already have this plan. Use the code when it has ended.',
  TOO_MANY_ATTEMPTS: 'Too many wrong codes. Try again later.',
  other: 'The code could not be used. Try again in a moment.',
};

/** Starts a plan with the code from an email. The link in that email fills it in (`?code=`). */
const PlanCodeForm: React.FC = () => {
  const { t } = useTranslation(['myPlan']);
  const [params] = useSearchParams();
  const [code, setCode] = useState(() => (params.get('code') ?? '').slice(0, 40));
  const { send, started, error, clearError, isSending } = usePlanCode();
  const formatDate = usePlanDate();
  const [field, problem] = [useId(), useId()];

  if (started) {
    return (
      <p role="status" className="mb-6 rounded-xl border border-emerald-200 bg-emerald-50 p-5 font-medium text-emerald-900 animate-fade-in motion-reduce:animate-none">
        {t('myPlan:planCode.started', { plan: started.productName, date: formatDate(started.expiresAt), defaultValue: '{{plan}} is yours until {{date}}.' })}
      </p>
    );
  }
  return (
    <form noValidate className="mb-6 rounded-xl border border-neutral-200 bg-white p-5" onSubmit={(event) => { event.preventDefault(); send(code); }}>
      <label htmlFor={field} className="block font-semibold text-neutral-800">{t('myPlan:planCode.label', 'Did you get a code for a plan?')}</label>
      <p className="mt-0.5 text-sm text-neutral-600">{t('myPlan:planCode.hint', 'We email it after your bank transfer, or as a gift.')}</p>
      <div className="mt-3 flex flex-col gap-3 sm:flex-row">
        <input id={field} value={code} onChange={(event) => { setCode(event.target.value); clearError(); }} autoComplete="off" autoCapitalize="characters" spellCheck={false} maxLength={40} placeholder="PLAN-12345678"
          aria-invalid={!!error} aria-describedby={error ? problem : undefined}
          className={`min-h-[44px] w-full rounded-lg border bg-white px-3 font-mono text-base uppercase focus:outline-none focus:ring-2 focus:ring-primary sm:max-w-xs ${error ? 'border-red-400' : 'border-neutral-300'}`} />
        <Button type="submit" isLoading={isSending} className="sm:min-h-[44px]">{t('myPlan:planCode.use', 'Start my plan')}</Button>
      </div>
      {error && <p id={problem} role="alert" className="mt-2 text-sm text-red-600">{t(`myPlan:planCode.errors.${error}`, ERRORS[error])}</p>}
    </form>
  );
};

export default PlanCodeForm;
