import React from 'react';
import { useTranslation } from 'react-i18next';
import { isPasswordTooLong } from '@/src/shared/utils/validation';

/** Under a field for a new password: appears while typing, as soon as the password is too long. */
const PasswordTooLongNotice: React.FC<{ id: string; password: string }> = ({ id, password }) => {
  const { t } = useTranslation(['auth']);
  if (!isPasswordTooLong(password)) return null;
  return (
    <p id={id} role="alert" className="mt-2 px-3 py-2.5 rounded-xl bg-red-50/80 border border-red-200/50 text-sm text-red-600 font-medium">
      {t('auth:validation.password.tooLong', 'Password is too long. Use at most 72 Latin letters, digits and signs, or about 36 Greek or Cyrillic letters.')}
    </p>
  );
};

export default PasswordTooLongNotice;
