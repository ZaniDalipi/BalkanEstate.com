import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import CodeField from './CodeField';
import type { CodeKind } from './codes';
import { useCodeForm } from './useCodeForm';

interface EnterCodeStepProps {
  onCode: (code: string) => Promise<void>;
  onExpired: () => void;
}

const CodeOf: React.FC<EnterCodeStepProps & { kind: CodeKind }> = ({ kind, onCode, onExpired }) => {
  const { t } = useTranslation(['auth']);
  const form = useCodeForm(kind, onCode, onExpired);
  return <CodeField autoFocus kind={kind} form={form} submitLabel={t('auth:twoStep.submit', 'Sign in')} />;
};

/** The second step for an admin whose app is connected: its code, or a recovery code when the phone is gone. */
const EnterCodeStep: React.FC<EnterCodeStepProps> = (props) => {
  const { t } = useTranslation(['auth']);
  const [kind, setKind] = useState<CodeKind>('app');
  return (
    <>
      <p className="mb-5 text-sm text-neutral-600">
        {kind === 'app'
          ? t('auth:twoStep.enterCodeHint', 'Open your authenticator app and type the 6-digit code for BalkanEstateAI.')
          : t('auth:twoStep.recoveryHint', 'Type one of the recovery codes you saved. Each one works once.')}
      </p>
      <CodeOf key={kind} kind={kind} {...props} />
      <button type="button" onClick={() => setKind(kind === 'app' ? 'recovery' : 'app')} className="w-full min-h-[44px] mt-2 text-sm font-semibold text-primary hover:underline">
        {kind === 'app' ? t('auth:twoStep.useRecovery', 'I don’t have my phone: use a recovery code') : t('auth:twoStep.useApp', 'Use the app instead')}
      </button>
    </>
  );
};

export default EnterCodeStep;
