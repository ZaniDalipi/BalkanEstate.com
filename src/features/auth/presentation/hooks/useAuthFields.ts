import { useEffect, useState } from 'react';
import { ALL_PHONE_COUNTRY_CODES, formatPhoneNumber } from '@/src/shared/constants/phoneCountryCodes';
import { checkPasswordRequirements, meetsAllRequirements, type PasswordRequirements } from '../../domain/passwordRules';
import { validateEmail, validatePassword, validatePhone, phoneDigits, type Translate } from '../../domain/authValidation';
import { usePhoneCountryCode } from './usePhoneCountryCode';

export type AuthView = 'login' | 'signup' | 'forgotPassword' | 'forgotPasswordSuccess';
export type AuthField = 'email' | 'password' | 'confirmPassword' | 'phone';
export type FieldErrors = Partial<Record<AuthField, string>>;
type Touched = Partial<Record<AuthField, boolean>>;

/**
 * The sign-in window's fields: their values, which were visited, their errors
 * (checked on leaving a field, then as the user types), and the sign-up
 * password rules. `onPasswordValid` runs when a new password meets them all.
 */
export function useAuthFields(view: AuthView, isOpen: boolean, t: Translate, onPasswordValid: () => void) {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [phoneCountryCode, setPhoneCountryCode] = usePhoneCountryCode(isOpen);
    const [phoneNumber, setPhoneNumber] = useState('');
    const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
    const [touched, setTouched] = useState<Touched>({});
    const [passwordRequirements, setPasswordRequirements] = useState<PasswordRequirements>(checkPasswordRequirements(''));
    const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

    const setError = (field: AuthField, error: string | null | undefined) =>
        setFieldErrors(prev => ({ ...prev, [field]: error || undefined }));
    const mismatch = (a: string, b: string) => (a !== b ? t('auth:validation.passwordsDoNotMatch', 'Passwords do not match') : undefined);

    // A fresh start each time the window opens or switches view.
    useEffect(() => {
        setFieldErrors({});
        setTouched({});
        setHasUnsavedChanges(false);
    }, [isOpen, view]);

    useEffect(() => {
        setHasUnsavedChanges([email, password, confirmPassword, phoneNumber].some(value => value.trim() !== ''));
    }, [email, password, confirmPassword, phoneNumber]);

    const changeEmail = (value: string) => {
        setEmail(value);
        if (touched.email) setError('email', validateEmail(value, t));
    };

    const changePassword = (value: string) => {
        setPassword(value);
        if (view === 'signup') {
            const requirements = checkPasswordRequirements(value);
            setPasswordRequirements(requirements);
            if (meetsAllRequirements(requirements)) {
                setError('password', undefined);
                onPasswordValid();
            }
            if (touched.confirmPassword && confirmPassword) setError('confirmPassword', mismatch(value, confirmPassword));
        } else if (touched.password) {
            setError('password', value.trim() ? undefined : t('auth:validation.pleaseEnterPassword', 'Please enter your password'));
        }
    };

    const changeConfirmPassword = (value: string) => {
        setConfirmPassword(value);
        if (touched.confirmPassword) setError('confirmPassword', mismatch(password, value));
    };

    const changePhoneCountry = (code: string) => {
        setPhoneCountryCode(code);
        // Re-format the number for the new country.
        if (phoneNumber) setPhoneNumber(formatPhoneNumber(code, phoneNumber.replace(/\D/g, '')));
        if (touched.phone) setError('phone', validatePhone(code, phoneNumber, t));
    };

    const changePhoneNumber = (raw: string) => {
        const formatted = formatPhoneNumber(phoneCountryCode, raw.replace(/\D/g, ''));
        setPhoneNumber(formatted);
        if (touched.phone) setError('phone', validatePhone(phoneCountryCode, formatted, t));
    };

    const blur = (field: AuthField) => {
        setTouched(prev => ({ ...prev, [field]: true }));
        if (field === 'email') setError('email', validateEmail(email, t));
        else if (field === 'password' && view === 'signup') setError('password', validatePassword(password, t));
        else if (field === 'confirmPassword') setError('confirmPassword', mismatch(password, confirmPassword));
        else if (field === 'phone') setError('phone', validatePhone(phoneCountryCode, phoneNumber, t));
    };

    /** Checks every field for sign-in or sign-up; shows the errors. True when it can be sent. */
    const validateForSubmit = (): boolean => {
        const errors: FieldErrors = { email: validateEmail(email, t) || undefined };
        if (view === 'signup') {
            // The password rule is named in English here, as before (see the open items).
            errors.password = validatePassword(password) || undefined;
            errors.confirmPassword = mismatch(password, confirmPassword);
            errors.phone = validatePhone(phoneCountryCode, phoneNumber, t) || undefined;
        } else if (!password.trim()) {
            errors.password = t('auth:validation.pleaseEnterPassword', 'Please enter your password');
        }
        setTouched({ email: true, password: true, confirmPassword: true, phone: true });
        setFieldErrors(errors);
        return !Object.values(errors).some(Boolean);
    };

    /** Checks the email for a password reset. True when it can be sent. */
    const validateResetEmail = (): boolean => {
        const error = validateEmail(email, t);
        setTouched({ email: true });
        setFieldErrors({ email: error || undefined });
        return !error;
    };

    /** The full phone number with its country code, or '' when none was typed. */
    const fullPhone = () => {
        const digits = phoneDigits(phoneNumber);
        return digits ? `${phoneCountryCode}${digits}` : '';
    };

    const clear = () => {
        setEmail('');
        setPassword('');
        setConfirmPassword('');
        setPhoneNumber('');
        setPhoneCountryCode(ALL_PHONE_COUNTRY_CODES[0].code);
        setHasUnsavedChanges(false);
    };

    return {
        email, password, confirmPassword, phoneCountryCode, phoneNumber,
        fieldErrors, touched, passwordRequirements, hasUnsavedChanges,
        changeEmail, changePassword, changeConfirmPassword, changePhoneCountry, changePhoneNumber,
        blur, validateForSubmit, validateResetEmail, fullPhone, clear,
    };
}

export type AuthFields = ReturnType<typeof useAuthFields>;
