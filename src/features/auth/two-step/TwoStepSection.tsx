import { toIntlLocale } from '@/src/shared/utils/intlLocale';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { useAppContext } from '@/context/AppContext';
import { authKeys } from '../api/authKeys';
import CodeField from './CodeField';
import RecoveryCodes from './RecoveryCodes';
import { getTwoStepStatus, replaceApp } from './twoStepApi';
import { useCodeForm } from './useCodeForm';
import { useRenewRecoveryCodes } from './useRenewRecoveryCodes';

const SHIMMER = 'animate-shimmer motion-reduce:animate-none bg-gradient-to-r from-neutral-200 via-neutral-100 to-neutral-200 bg-[length:200%_100%]';
const FEW_CODES = 3;
type Action = 'codes' | 'phone';

const ActionForm: React.FC<{ hint: string; submitLabel: string; onCode: (code: string) => Promise<void> }> = ({ hint, submitLabel, onCode }) => {
  const form = useCodeForm('app', onCode);
  return (
    <div className="max-w-sm mt-4">
      <p className="mb-3 text-sm text-neutral-600">{hint}</p>
      <CodeField form={form} submitLabel={submitLabel} autoFocus />
    </div>
  );
};

/** An admin's own two-step sign-in: how many recovery codes are left, new ones, and moving to a new phone. */
const TwoStepSection: React.FC = () => {
  const { t, i18n } = useTranslation(['auth']);
  const { logout } = useAppContext();
  const { data: status, isError, refetch } = useQuery({ queryKey: authKeys.secondStepStatus(), queryFn: getTwoStepStatus });
  const renew = useRenewRecoveryCodes();
  const [action, setAction] = useState<Action | null>(null);
  const [newCodes, setNewCodes] = useState<string[] | null>(null);

  const button = (name: Action, label: string) => (
    <button type="button" aria-expanded={action === name} onClick={() => setAction(action === name ? null : name)} className="min-h-[44px] px-4 rounded-xl border border-neutral-300 text-sm font-semibold text-neutral-800 hover:bg-neutral-50">
      {label}
    </button>
  );

  return (
    <section aria-labelledby="two-step-heading" className="p-4 sm:p-6 bg-white/60 border border-neutral-200 rounded-2xl">
      <h3 id="two-step-heading" className="mb-2 text-lg font-semibold text-neutral-800">{t('auth:twoStep.title', 'Two-step sign-in')}</h3>
      {!status && !isError && <div data-testid="two-step-loading" className={`h-5 w-60 max-w-full rounded ${SHIMMER}`} />}
      {isError && (
        <p role="alert" className="text-sm text-red-600">
          {t('auth:twoStep.setupFailed', 'The setup could not be loaded.')}{' '}
          <button type="button" onClick={() => void refetch()} className="min-h-[44px] font-semibold underline">{t('auth:twoStep.tryAgain', 'Try again')}</button>
        </p>
      )}
      {newCodes && <RecoveryCodes codes={newCodes} onSaved={() => setNewCodes(null)} />}
      {status && !newCodes && (
        <>
          <p className="text-sm text-neutral-600">
            {status.since && <>{t('auth:twoStep.onSince', 'On since {{date}}.', { date: new Date(status.since).toLocaleDateString(toIntlLocale(i18n?.language)) })}{' '}</>}
            <span className={status.recoveryCodesLeft <= FEW_CODES ? 'font-semibold text-red-600' : ''}>
              {t('auth:twoStep.codesLeft', 'Recovery codes left: {{left}}', { left: status.recoveryCodesLeft })}
            </span>
          </p>
          <div className="flex flex-wrap gap-2 mt-4">
            {button('codes', t('auth:twoStep.newCodes', 'Make new recovery codes'))}
            {button('phone', t('auth:twoStep.newPhone', 'Move to a new phone'))}
          </div>
          {action === 'codes' && (
            <ActionForm key="codes" submitLabel={t('auth:twoStep.newCodes', 'Make new recovery codes')}
              hint={t('auth:twoStep.newCodesHint', 'Type the code from your app. The old recovery codes stop working.')}
              onCode={async (code) => { setNewCodes(await renew.mutateAsync(code)); setAction(null); }} />
          )}
          {action === 'phone' && (
            <ActionForm key="phone" submitLabel={t('auth:twoStep.newPhone', 'Move to a new phone')}
              hint={t('auth:twoStep.newPhoneHint', 'Type the code from your old phone. You are signed out everywhere, and connect the new phone when you sign in again.')}
              onCode={async (code) => { await replaceApp(code); await logout(); }} />
          )}
        </>
      )}
    </section>
  );
};

export default TwoStepSection;
