import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAppContext } from '@/context/AppContext';
import { validateFullPhone } from '@/src/shared/components/ui/PhoneInput';
import { validateEmail } from '@/src/shared/utils/validation';

export interface VisitorDetails { name: string; email: string; phone: string; message: string }
export type VisitorField = keyof VisitorDetails;
type Errors = Partial<Record<VisitorField, string>>;

/**
 * Who asks for a viewing. Filled in from the account of a signed-in visitor,
 * who can still change it; empty for everybody else. Starts afresh each time
 * the form opens.
 */
export function useVisitorDetails(isOpen: boolean) {
  const { t } = useTranslation(['rental', 'auth']);
  const { currentUser } = useAppContext().state;
  const fromAccount: VisitorDetails = {
    name: currentUser?.name ?? '',
    email: currentUser?.email ?? '',
    // Without its country code the field would put a wrong one in front.
    phone: currentUser?.phone?.trim().startsWith('+') ? currentUser.phone : '',
    message: '',
  };
  const { name, email, phone } = fromAccount;
  const [typed, setTyped] = useState<Partial<VisitorDetails>>({});
  const [errors, setErrors] = useState<Errors>({});
  const details: VisitorDetails = { name, email, phone, message: '', ...typed };

  useEffect(() => {
    if (isOpen) return;
    setTyped({});
    setErrors({});
  }, [isOpen]);

  /** The number is judged the way registration does. */
  const phoneError = useCallback((value: string) => validateFullPhone(value, false, t) ?? undefined, [t]);

  const change = useCallback((field: VisitorField, value: string) => {
    setTyped((before) => ({ ...before, [field]: value }));
    // A message about the number follows the typing; it first appears on "Review" or on leaving the field.
    setErrors((before) => ({ ...before, [field]: field === 'phone' && before.phone ? phoneError(value) : undefined }));
  }, [phoneError]);

  const checkPhone = () => setErrors((before) => ({ ...before, phone: phoneError(details.phone) }));

  /** Shows what is wrong next to each field; true when nothing is. */
  const validate = (): boolean => {
    const found: Errors = {
      name: details.name.trim() ? undefined : t('rental:viewing.errors.nameRequired', 'Name is required'),
      email: !details.email.trim()
        ? t('rental:viewing.errors.emailRequired', 'Email is required')
        : validateEmail(details.email.trim()).isValid ? undefined : t('rental:viewing.errors.emailInvalid', 'Please enter a valid email'),
      phone: phoneError(details.phone),
    };
    setErrors(found);
    return !Object.values(found).some(Boolean);
  };

  const isChanged = (Object.keys(typed) as VisitorField[]).some((field) => typed[field] !== fromAccount[field]);
  return { details, errors, change, checkPhone, validate, isChanged };
}
