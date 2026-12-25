import React from 'react';
import { useTranslation } from 'react-i18next';

interface ConfirmPasswordFieldProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  /** Why the change was not accepted, shown next to the field. */
  error?: string | null;
}

/** Asks for the current password before something that could lock the owner out. */
export const ConfirmPasswordField: React.FC<ConfirmPasswordFieldProps> = ({ id, value, onChange, error }) => {
  const { t } = useTranslation('account');
  const errorId = `${id}-error`;
  return (
    <div className="mt-3">
      <label htmlFor={id} className="block text-sm font-medium text-neutral-700 mb-1">
        {t('security.enterPasswordToConfirm', 'Enter your password to confirm')}
      </label>
      <input
        id={id}
        type="password"
        autoComplete="current-password"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={!!error}
        aria-describedby={error ? errorId : undefined}
        className="w-full min-h-[44px] px-4 py-2 border border-neutral-300 rounded-xl text-base focus:ring-2 focus:ring-primary focus:border-primary bg-white/60"
      />
      {error && <p id={errorId} role="alert" className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
};
