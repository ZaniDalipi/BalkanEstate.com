import React, { useId } from 'react';
import { useTranslation } from 'react-i18next';
import WaitNotice from '../waiting/WaitNotice';
import type { CodeKind } from './codes';
import type { CodeForm } from './useCodeForm';

interface CodeFieldProps {
  kind?: CodeKind;
  form: CodeForm;
  submitLabel: string;
  autoFocus?: boolean;
}

/** The field for a code, its button, and what went wrong. */
const CodeField: React.FC<CodeFieldProps> = ({ kind = 'app', form, submitLabel, autoFocus = false }) => {
  const { t } = useTranslation(['auth']);
  const id = useId();
  const isWaiting = form.wait.left > 0;
  return (
    <form noValidate onSubmit={(event) => { event.preventDefault(); void form.submit(); }} className="space-y-3">
      <div>
        <label htmlFor={id} className="block mb-1 text-sm font-medium text-neutral-700">
          {kind === 'app' ? t('auth:twoStep.codeLabel', '6-digit code') : t('auth:twoStep.recoveryLabel', 'Recovery code')}
        </label>
        <input
          id={id}
          type="text"
          inputMode={kind === 'app' ? 'numeric' : 'text'}
          autoComplete={kind === 'app' ? 'one-time-code' : 'off'}
          autoCapitalize="characters"
          spellCheck={false}
          autoFocus={autoFocus}
          data-autofocus={autoFocus || undefined}
          value={form.code}
          onChange={(event) => form.type(event.target.value)}
          aria-invalid={!!form.error}
          aria-describedby={form.error ? `${id}-error` : undefined}
          className={`w-full min-h-[52px] px-4 rounded-xl border-2 bg-white text-center text-xl font-semibold tabular-nums text-neutral-900 focus:outline-none focus:ring-4 ${kind === 'app' ? 'tracking-[0.4em]' : 'tracking-wider'} ${form.error ? 'border-red-300 focus:ring-red-100' : 'border-neutral-300 focus:border-primary focus:ring-primary/10'}`}
        />
        {form.error && <p id={`${id}-error`} role="alert" className="mt-1.5 text-sm font-medium text-red-600">{form.error}</p>}
      </div>
      <WaitNotice wait={form.wait} />
      <button
        type="submit"
        disabled={form.isSending || isWaiting}
        className="w-full min-h-[48px] px-4 rounded-xl bg-primary text-white font-semibold hover:bg-primary-dark transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {form.isSending ? t('auth:twoStep.checking', 'Checking…') : submitLabel}
      </button>
    </form>
  );
};

export default CodeField;
