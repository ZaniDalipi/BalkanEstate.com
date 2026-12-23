import React from 'react';
import { useTranslation } from 'react-i18next';
import type { PasswordRequirements } from '../../../domain/passwordRules';

const RequirementItem: React.FC<{ met: boolean; text: string }> = ({ met, text }) => (
    <div className="flex items-center gap-2 transition-all duration-300">
        <div className={`w-4 h-4 rounded-full flex items-center justify-center transition-all duration-300 ${met ? 'bg-green-500 scale-100' : 'bg-neutral-300/60 scale-90'}`}>
            {met && (
                <svg className="w-3 h-3 text-white animate-in zoom-in-50 duration-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                </svg>
            )}
        </div>
        <span className={`text-xs transition-all duration-300 ${met ? 'text-green-700 font-medium' : 'text-neutral-500'}`}>
            {text}
        </span>
    </div>
);

/** The sign-up password rules, ticked off as they are met. */
const PasswordRequirementsIndicator: React.FC<{ requirements: PasswordRequirements }> = ({ requirements }) => {
    const { t } = useTranslation(['auth']);
    return (
        <div className="mt-3 p-4 bg-white/40 backdrop-blur-sm rounded-2xl border border-white/50 space-y-2.5 shadow-inner">
            <p className="text-xs font-semibold text-neutral-600 mb-3">{t('auth:validation.passwordRequirements', 'Password requirements:')}</p>
            <div className="grid grid-cols-1 gap-2">
                <RequirementItem met={requirements.minLength} text={t('auth:validation.requirements.minLength', 'At least 8 characters')} />
                <RequirementItem met={requirements.hasUppercase} text={t('auth:validation.requirements.hasUppercase', 'One uppercase letter (A-Z)')} />
                <RequirementItem met={requirements.hasLowercase} text={t('auth:validation.requirements.hasLowercase', 'One lowercase letter (a-z)')} />
                <RequirementItem met={requirements.hasNumber} text={t('auth:validation.requirements.hasNumber', 'One number (0-9)')} />
                <RequirementItem met={requirements.hasSpecialChar} text={t('auth:validation.requirements.hasSpecialChar', 'One special character (!@#$%...)')} />
                <RequirementItem met={requirements.noSequential} text={t('auth:validation.requirements.noSequential', 'No sequential characters (123, abc)')} />
                <RequirementItem met={requirements.notCommon} text={t('auth:validation.requirements.notCommon', 'Not a common password')} />
            </div>
        </div>
    );
};

export default PasswordRequirementsIndicator;
