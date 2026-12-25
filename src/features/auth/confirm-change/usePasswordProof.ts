import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useWait, type Wait } from '../waiting/useWait';

const codeOf = (error: unknown): unknown => (typeof error === 'object' && error !== null && 'code' in error ? error.code : null);

export interface PasswordProof {
  password: string;
  type: (value: string) => void;
  error: string | null;
  isSending: boolean;
  wait: Wait;
  submit: () => Promise<void>;
}

/** The password field of the confirmation. `onNoPassword` for an account that signs in with Google only. */
export const usePasswordProof = (send: (password: string) => Promise<void>, onNoPassword: () => void): PasswordProof => {
  const { t } = useTranslation(['auth']);
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  const wait = useWait();

  const submit = async (): Promise<void> => {
    if (isSending || wait.left > 0) return;
    if (!password) {
      setError(t('auth:confirmChange.passwordMissing', 'Type your password.'));
      return;
    }
    setIsSending(true);
    setError(null);
    try {
      await send(password);
    } catch (failure) {
      if (codeOf(failure) === 'NO_PASSWORD') { onNoPassword(); return; }
      setPassword('');
      if (wait.startFrom(failure)) return;
      if (codeOf(failure) === 'INCORRECT_PASSWORD') setError(t('auth:confirmChange.wrongPassword', 'That password is not right.'));
      else setError(failure instanceof Error && failure.message ? failure.message : t('auth:validation.genericError', 'An error occurred. Please try again.'));
    } finally {
      setIsSending(false);
    }
  };

  return { password, type: (value) => { setPassword(value); setError(null); }, error, isSending, wait, submit };
};
