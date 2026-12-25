import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useWait, type Wait } from '../waiting/useWait';
import { isCompleteCode, tidyCode, type CodeKind } from './codes';

const codeOf = (error: unknown): unknown => (typeof error === 'object' && error !== null && 'code' in error ? error.code : null);

export interface CodeForm {
  code: string;
  type: (value: string) => void;
  error: string | null;
  isSending: boolean;
  wait: Wait;
  submit: () => Promise<void>;
}

/** One code field: tidies what is typed, sends it, and says why it was refused. `onExpired` when the sign-in took too long. */
export const useCodeForm = (kind: CodeKind, send: (code: string) => Promise<void>, onExpired?: () => void): CodeForm => {
  const { t } = useTranslation(['auth']);
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  const wait = useWait();

  const type = useCallback((value: string) => { setCode(tidyCode(kind, value)); setError(null); }, [kind]);

  const reasonFor = (failure: unknown): string => {
    if (codeOf(failure) === 'INCORRECT_CODE') {
      return kind === 'app'
        ? t('auth:twoStep.wrongCode', 'That code is not right. Use the newest one in the app.')
        : t('auth:twoStep.wrongRecoveryCode', 'That recovery code is not right, or it was used already.');
    }
    return failure instanceof Error && failure.message ? failure.message : t('auth:validation.genericError', 'An error occurred. Please try again.');
  };

  const submit = async (): Promise<void> => {
    if (isSending || wait.left > 0) return;
    if (!isCompleteCode(kind, code)) {
      setError(kind === 'app' ? t('auth:twoStep.codeFormat', 'Type all 6 digits.') : t('auth:twoStep.recoveryFormat', 'A recovery code has 12 letters and digits.'));
      return;
    }
    setIsSending(true);
    setError(null);
    try {
      await send(code);
    } catch (failure) {
      if (codeOf(failure) === 'SECOND_STEP_EXPIRED' && onExpired) { onExpired(); return; }
      setCode('');
      if (!wait.startFrom(failure)) setError(reasonFor(failure));
    } finally {
      setIsSending(false);
    }
  };

  return { code, type, error, isSending, wait, submit };
};
