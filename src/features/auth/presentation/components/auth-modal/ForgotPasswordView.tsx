import React from 'react';
import { useTranslation } from 'react-i18next';
import EmailField from './EmailField';
import FormError from './FormError';
import type { AuthFields } from '../../hooks/useAuthFields';

interface ForgotPasswordViewProps {
    fields: AuthFields;
    error: string | null;
    isLoading: boolean;
    onSubmit: (e: React.FormEvent) => void;
    onBack: () => void;
}

/** Asks for the email to send a reset link to. */
const ForgotPasswordView: React.FC<ForgotPasswordViewProps> = ({ fields, error, isLoading, onSubmit, onBack }) => {
    const { t } = useTranslation(['auth', 'common']);
    return (
        <>
            <h3 className="text-xl font-bold text-center mb-3 text-neutral-800">{t('auth:forgotPassword.title')}</h3>
            <p className="text-sm text-neutral-500 text-center mb-6">{t('auth:forgotPassword.subtitle')}</p>

            <FormError message={error} />

            <form onSubmit={onSubmit} noValidate className="space-y-4">
                <EmailField fields={fields} id="resetEmail" />
                <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full py-4 px-6 rounded-2xl text-base font-bold text-white
                               bg-primary hover:bg-primary-dark
                               shadow-lg   hover:shadow-md  
                               transition-all duration-300 hover:scale-[1.02] active:scale-[0.98]
                               disabled:opacity-50"
                >
                    {isLoading ? t('common:loading') : t('auth:forgotPassword.submit')}
                </button>
                <button
                    type="button"
                    onClick={onBack}
                    className="w-full text-sm font-semibold text-primary hover:text-primary-dark transition-colors mt-2"
                >
                    {t('auth:forgotPassword.backToLogin')}
                </button>
            </form>
        </>
    );
};

export default ForgotPasswordView;
