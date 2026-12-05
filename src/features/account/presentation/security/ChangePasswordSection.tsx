import React from 'react';
import { useTranslation } from 'react-i18next';
import FormMessage from './FormMessage';
import PasswordField from './PasswordField';
import { usePasswordForm } from './usePasswordForm';

const SUBMIT = 'w-full px-4 py-2 bg-primary/80 backdrop-blur-sm text-white font-medium rounded-xl hover:bg-primary transition-all shadow-lg shadow-primary/20 border border-primary/30 disabled:opacity-50 disabled:cursor-not-allowed';

/** Change the password, or set one when the account signs in with Google or Apple only. */
const ChangePasswordSection: React.FC = () => {
  const { t } = useTranslation(['account']);
  const f = usePasswordForm();
  const ids = f.setsPassword ? { next: 'newPasswordSet', repeat: 'confirmPasswordSet' } : { next: 'newPassword', repeat: 'confirmPassword' };
  const setLabel = t('security.setPassword', 'Set a Password');

  return (
    <div className="bg-white/30 backdrop-blur-sm border border-white/40 rounded-2xl p-6">
      {f.setsPassword ? (
        <>
          <h3 className="text-lg font-semibold text-neutral-800 mb-2">{setLabel}</h3>
          <p className="text-sm text-neutral-500 mb-4">
            {t('security.setPasswordDescription', 'You signed in with a social account. Set a password to also be able to log in with your email and password.')}
          </p>
        </>
      ) : (
        <h3 className="text-lg font-semibold text-neutral-800 mb-4">{t('security.changePassword')}</h3>
      )}

      {f.error && <FormMessage type="error" message={f.error} />}
      {f.success && <FormMessage type="success" message={f.success} />}

      <form onSubmit={f.submit} className="space-y-4">
        {!f.setsPassword && (
          <PasswordField id="currentPassword" label={t('security.currentPassword')} value={f.current} onChange={f.setCurrent} disabled={f.busy} />
        )}
        <PasswordField id={ids.next} label={t('security.newPassword')} value={f.next} onChange={f.setNext} disabled={f.busy} hint={t('security.passwordRequirements')} />
        <PasswordField id={ids.repeat} label={t('security.confirmNewPassword')} value={f.repeat} onChange={f.setRepeat} disabled={f.busy} />
        <button type="submit" disabled={f.busy} className={SUBMIT}>
          {f.setsPassword
            ? (f.busy ? t('security.settingPassword', 'Setting password...') : setLabel)
            : (f.busy ? t('security.changingPassword') : t('security.changePassword'))}
        </button>
      </form>
    </div>
  );
};

export default ChangePasswordSection;
