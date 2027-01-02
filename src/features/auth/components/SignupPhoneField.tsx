import React from 'react';
import { useTranslation } from 'react-i18next';
import PhoneInput from '@/src/shared/components/ui/PhoneInput';

/** The phone number of a new account. Everybody starts as a buyer, who can leave it out. */
const SignupPhoneField: React.FC<{ value: string; onChange: (fullPhone: string) => void }> = ({ value, onChange }) => {
  const { t } = useTranslation(['auth']);
  return (
    <div>
      <label htmlFor="phone" className="sr-only">{t('auth:signup.phoneOptional', 'Phone (optional)')}</label>
      <PhoneInput id="phone" variant="glass" value={value} onChange={onChange} describedBy="phone-hint" />
      <p id="phone-hint" className="mt-1.5 px-1 text-xs text-neutral-600">{t('auth:signup.phoneHint', 'Optional. You only need a number to sell or to work as an agent.')}</p>
    </div>
  );
};

export default SignupPhoneField;
