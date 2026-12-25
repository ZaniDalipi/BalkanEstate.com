import React, { useId } from 'react';
import { useTranslation } from 'react-i18next';
import WaitNotice from '../waiting/WaitNotice';
import { usePasswordProof } from './usePasswordProof';

interface PasswordProofFormProps {
  onPassword: (password: string) => Promise<void>;
  onNoPassword: () => void;
}

const PasswordProofForm: React.FC<PasswordProofFormProps> = ({ onPassword, onNoPassword }) => {
  const { t } = useTranslation(['auth']);
  const id = useId();
  const form = usePasswordProof(onPassword, onNoPassword);
  return (
    <form noValidate onSubmit={(event) => { event.preventDefault(); void form.submit(); }} className="space-y-3">
      <div>
        <label htmlFor={id} className="block mb-1 text-sm font-medium text-neutral-700">{t('auth:confirmChange.password', 'Password')}</label>
        <input
          id={id}
          type="password"
          autoComplete="current-password"
          autoFocus
          data-autofocus
          value={form.password}
          onChange={(event) => form.type(event.target.value)}
          aria-invalid={!!form.error}
          aria-describedby={form.error ? `${id}-error` : undefined}
          className={`w-full min-h-[48px] px-4 rounded-xl border-2 bg-white text-neutral-900 focus:outline-none focus:ring-4 ${form.error ? 'border-red-300 focus:ring-red-100' : 'border-neutral-300 focus:border-primary focus:ring-primary/10'}`}
        />
        {form.error && <p id={`${id}-error`} role="alert" className="mt-1.5 text-sm font-medium text-red-600">{form.error}</p>}
      </div>
      <WaitNotice wait={form.wait} />
      <button
        type="submit"
        disabled={form.isSending || form.wait.left > 0}
        className="w-full min-h-[48px] px-4 rounded-xl bg-primary text-white font-semibold hover:bg-primary-dark transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {form.isSending ? t('auth:twoStep.checking', 'Checking…') : t('auth:confirmChange.submit', 'Confirm')}
      </button>
    </form>
  );
};

export default PasswordProofForm;
