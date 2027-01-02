import React from 'react';
import { useTranslation } from 'react-i18next';
import type { User } from '@/src/shared/types/models';
import PhoneInput from '@/src/shared/components/ui/PhoneInput';
import { ConfirmPasswordField } from '@/src/shared/components/ConfirmPasswordField';
import { FLOATING_INPUT, FLOATING_LABEL } from './profileStyles';

interface Props {
  formData: User;
  savedEmail: string;
  onChange: (patch: Partial<Pick<User, 'name' | 'email' | 'phone'>>) => void;
  /** Accounts with a password confirm it before the address changes. */
  emailPassword?: { value: string; onChange: (value: string) => void; error: string | null };
}

/** Name, email (warning that a new one signs out) and phone. */
const PersonalInfoFields: React.FC<Props> = ({ formData, savedEmail, onChange, emailPassword }) => {
  const { t } = useTranslation(['account']);
  return (
    <fieldset className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <legend className="sr-only">{t('account:ui.myAccountPage.personalInformation', 'Personal Information')}</legend>
      <div className="relative">
        <input type="text" id="name" value={formData.name} onChange={(e) => onChange({ name: e.target.value })} className={FLOATING_INPUT} placeholder=" " />
        <label htmlFor="name" className={FLOATING_LABEL}>{t('profile.fullName')}</label>
      </div>
      <div className="relative">
        <input type="email" id="email" value={formData.email} onChange={(e) => onChange({ email: e.target.value })} className={FLOATING_INPUT} placeholder=" " />
        <label htmlFor="email" className={FLOATING_LABEL}>{t('profile.email')}</label>
        {formData.email !== savedEmail && (
          <p className="mt-1 text-xs text-amber-600 font-medium">
            {t('profile.emailChangeWarning', 'Changing your email will require re-verification and you will be logged out.')}
          </p>
        )}
        {formData.email !== savedEmail && emailPassword && (
          <ConfirmPasswordField id="emailChangePassword" value={emailPassword.value} onChange={emailPassword.onChange} error={emailPassword.error} />
        )}
      </div>
      <div className="md:col-span-2">
        <label className="block text-sm font-medium text-neutral-600 mb-1.5">{t('profile.phone')}</label>
        <PhoneInput value={formData.phone || ''} onChange={phone => onChange({ phone })} />
      </div>
    </fieldset>
  );
};

export default PersonalInfoFields;
