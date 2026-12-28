import React, { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/src/shared/components/ui/Button';
import type { CodeError } from '../../domain/agentCode';
import { useEnterCode } from '../hooks/useEnterCode';

const ERRORS: Record<CodeError, string> = {
  empty: 'Enter the code you got from the agency.',
  format: 'A code looks like this: ABC-12345678.',
  COUPON_ALREADY_USED: 'This code has already been used. Ask the agency for a new one.',
  COUPON_EXPIRED: 'This code does not work any more. Ask the agency for a new one.',
  INVALID_COUPON: 'We do not know this code. Check it and try again.',
  NO_SEAT: 'All seats of this agency are taken. Get Pro, or ask the agency to free a seat.',
  AGENCY_SUBSCRIPTION_INACTIVE: 'The plan of this agency has ended, so its codes do not work now.',
  other: 'The code could not be used. Try again in a moment.',
};

/** An agent code from an agency, entered on the account page. */
const EnterCodeForm: React.FC = () => {
  const { t } = useTranslation(['myPlan']);
  const [code, setCode] = useState('');
  const { send, error, clearError, isSending } = useEnterCode();
  const [field, problem] = [useId(), useId()];

  return (
    <form noValidate className="mt-4" onSubmit={(event) => { event.preventDefault(); send(code); }}>
      <label htmlFor={field} className="block text-sm font-medium text-neutral-800">{t('myPlan:code.label', 'Agent code from your agency')}</label>
      <div className="mt-1.5 flex flex-col gap-3 sm:flex-row">
        <input id={field} value={code} onChange={(event) => { setCode(event.target.value); clearError(); }} autoComplete="off" autoCapitalize="characters" spellCheck={false} maxLength={20}
          placeholder="ABC-12345678" aria-invalid={!!error} aria-describedby={error ? problem : undefined}
          className={`min-h-[44px] w-full rounded-lg border bg-white px-3 font-mono text-base uppercase focus:outline-none focus:ring-2 focus:ring-primary sm:max-w-xs ${error ? 'border-red-400' : 'border-neutral-300'}`} />
        <Button type="submit" isLoading={isSending} className="sm:min-h-[44px]">{t('myPlan:code.use', 'Use this code')}</Button>
      </div>
      {error && <p id={problem} role="alert" className="mt-2 text-sm text-red-600">{t(`myPlan:code.errors.${error}`, ERRORS[error])}</p>}
    </form>
  );
};

export default EnterCodeForm;
