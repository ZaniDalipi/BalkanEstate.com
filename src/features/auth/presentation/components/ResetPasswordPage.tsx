import React from 'react';
import { useTranslation } from 'react-i18next';
import AuthCard from './AuthCard';
import FloatingPasswordInput from './reset-password/FloatingPasswordInput';
import ResetRequirementsList from './reset-password/ResetRequirementsList';
import { useResetPassword } from './reset-password/useResetPassword';

/** The page the emailed reset link opens: choose a new password. */
const ResetPasswordPage: React.FC = () => {
    const { t } = useTranslation(['auth']);
    const reset = useResetPassword();

    if (reset.success) {
        return (
            <AuthCard>
                <div className="text-center">
                    <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-green-100 mb-4">
                        <svg className="h-6 w-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                    </div>
                    <h3 className="text-2xl font-bold text-gray-900 mb-2">{t('resetPassword.successTitle')}</h3>
                    <p className="text-gray-600 mb-4">{t('resetPassword.successMessage')}</p>
                    <p className="text-sm text-gray-500">{t('resetPassword.redirecting')}</p>
                </div>
            </AuthCard>
        );
    }

    return (
        <AuthCard>
            <h2 className="text-2xl font-bold text-center text-gray-900 mb-2">{t('resetPassword.title')}</h2>
            <p className="text-center text-gray-600 mb-6">{t('resetPassword.subtitle')}</p>

            {reset.error && (
                <div role="alert" className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
                    <p className="text-red-800 text-sm">{reset.error}</p>
                </div>
            )}

            <form onSubmit={reset.submit} className="space-y-4">
                <FloatingPasswordInput
                    id="password"
                    label={t('resetPassword.newPassword')}
                    value={reset.password}
                    onChange={reset.changePassword}
                    disabled={!reset.token}
                />

                {reset.password && <ResetRequirementsList requirements={reset.requirements} />}

                <FloatingPasswordInput
                    id="confirmPassword"
                    label={t('resetPassword.confirmPassword')}
                    value={reset.confirmPassword}
                    onChange={reset.setConfirmPassword}
                    disabled={!reset.token}
                />

                <button
                    type="submit"
                    disabled={reset.isLoading || !reset.token}
                    className="w-full py-3 px-4 rounded-lg shadow-sm text-lg font-bold text-white bg-primary hover:bg-primary-dark disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                    {reset.isLoading ? t('resetPassword.submitting') : t('resetPassword.submit')}
                </button>

                <button
                    type="button"
                    onClick={reset.backToLogin}
                    className="w-full text-sm font-semibold text-primary hover:underline mt-4"
                >
                    {t('resetPassword.backToLogin')}
                </button>
            </form>
        </AuthCard>
    );
};

export default ResetPasswordPage;
