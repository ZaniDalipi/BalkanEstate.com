import React from 'react';
import { useTranslation } from 'react-i18next';

/** "Check your email", after the reset link was sent. */
const ForgotPasswordSuccess: React.FC<{ email: string; onBack: () => void }> = ({ email, onBack }) => {
    const { t } = useTranslation(['auth']);
    return (
        <div className="text-center py-4">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-green-100/80 backdrop-blur-sm flex items-center justify-center animate-in zoom-in-50 duration-300">
                <svg className="w-8 h-8 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
            </div>
            <h3 className="text-xl font-bold mb-3 text-neutral-800">{t('auth:forgotPassword.checkEmail')}</h3>
            <p className="text-sm text-neutral-500 mb-6">{t('auth:forgotPassword.emailSent', { email })}</p>
            <button
                onClick={onBack}
                className="w-full py-4 px-6 rounded-2xl font-bold text-white
                           bg-primary hover:bg-primary-dark
                           shadow-lg   transition-all duration-300"
            >
                {t('auth:forgotPassword.backToLogin')}
            </button>
        </div>
    );
};

export default ForgotPasswordSuccess;
