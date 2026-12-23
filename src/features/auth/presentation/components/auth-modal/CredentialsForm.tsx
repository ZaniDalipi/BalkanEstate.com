import React from 'react';
import { useTranslation } from 'react-i18next';
import EmailField from './EmailField';
import PhoneField from './PhoneField';
import PasswordInput from './PasswordInput';
import ValidationError from './ValidationError';
import PasswordRequirementsIndicator from './PasswordRequirementsIndicator';
import SubmitButton from './SubmitButton';
import type { AuthFields } from '../../hooks/useAuthFields';

interface CredentialsFormProps {
    view: 'login' | 'signup';
    fields: AuthFields;
    isLoading: boolean;
    onSubmit: (e: React.FormEvent) => void;
    onForgotPassword: () => void;
}

/**
 * The sign-in / sign-up fields. Phone held sideways: fields pair up two across
 * (email | password; signing up, email and phone get a row each, then
 * password | confirm) so the whole form fits the short screen.
 */
const CredentialsForm: React.FC<CredentialsFormProps> = ({ view, fields, isLoading, onSubmit, onForgotPassword }) => {
    const { t } = useTranslation(['auth']);
    const signingUp = view === 'signup';
    const { fieldErrors, touched } = fields;
    return (
        <form onSubmit={onSubmit} noValidate className="space-y-4 landscape:space-y-0 landscape:grid landscape:grid-cols-2 landscape:gap-x-3 landscape:gap-y-2.5 landscape:items-start">
            <EmailField fields={fields} id="email" className={signingUp ? 'landscape:col-span-2' : undefined} />

            {signingUp && <PhoneField fields={fields} />}

            <div>
                <PasswordInput
                    id="password"
                    value={fields.password}
                    onChange={e => fields.changePassword(e.target.value)}
                    onBlur={() => fields.blur('password')}
                    hasError={!!fieldErrors.password && !!touched.password}
                    placeholder={t('auth:login.password')}
                    autoComplete={signingUp ? 'new-password' : 'current-password'}
                />
                <ValidationError
                    message={fieldErrors.password}
                    show={!!touched.password && !!fieldErrors.password && view === 'login'}
                />
                {signingUp && fields.password && (
                    <PasswordRequirementsIndicator requirements={fields.passwordRequirements} />
                )}
            </div>

            {view === 'login' && (
                <div className="text-right landscape:col-span-2 landscape:-mt-1">
                    <button
                        type="button"
                        onClick={onForgotPassword}
                        className="text-sm font-semibold text-primary hover:text-primary-dark transition-colors"
                    >
                        {t('auth:login.forgotPassword')}
                    </button>
                </div>
            )}

            {signingUp && (
                <div>
                    <PasswordInput
                        id="confirmPassword"
                        value={fields.confirmPassword}
                        onChange={e => fields.changeConfirmPassword(e.target.value)}
                        onBlur={() => fields.blur('confirmPassword')}
                        hasError={!!fieldErrors.confirmPassword && !!touched.confirmPassword}
                        placeholder={t('auth:signup.confirmPassword')}
                    />
                    <ValidationError
                        message={fieldErrors.confirmPassword}
                        show={!!touched.confirmPassword && !!fieldErrors.confirmPassword}
                    />
                </div>
            )}

            <SubmitButton isLoading={isLoading} label={view === 'login' ? t('auth:login.submit') : t('auth:signup.submit')} />
        </form>
    );
};

export default CredentialsForm;
