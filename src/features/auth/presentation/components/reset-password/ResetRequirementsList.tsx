import React from 'react';
import { useTranslation } from 'react-i18next';
import type { PasswordRequirements } from '../../../domain/passwordRules';

const RequirementItem: React.FC<{ met: boolean; text: string }> = ({ met, text }) => (
    <div className="flex items-center gap-2">
        <div className={`w-4 h-4 rounded-full flex items-center justify-center transition-all ${met ? 'bg-green-500' : 'bg-gray-300'}`}>
            {met && (
                <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                </svg>
            )}
        </div>
        <span className={`text-xs transition-colors ${met ? 'text-green-700 font-medium' : 'text-gray-600'}`}>
            {text}
        </span>
    </div>
);

/** The new password's rules, ticked off as they are met. */
const ResetRequirementsList: React.FC<{ requirements: PasswordRequirements }> = ({ requirements }) => {
    const { t } = useTranslation(['auth']);
    return (
        <div className="mt-3 p-3 bg-gray-50 rounded-lg border border-gray-200 space-y-2">
            <p className="text-xs font-semibold text-gray-700 mb-2">{t('resetPassword.requirements.title')}</p>
            <RequirementItem met={requirements.minLength} text={t('resetPassword.requirements.minLength')} />
            <RequirementItem met={requirements.hasUppercase} text={t('resetPassword.requirements.hasUppercase')} />
            <RequirementItem met={requirements.hasLowercase} text={t('resetPassword.requirements.hasLowercase')} />
            <RequirementItem met={requirements.hasNumber} text={t('resetPassword.requirements.hasNumber')} />
            <RequirementItem met={requirements.hasSpecialChar} text={t('resetPassword.requirements.hasSpecialChar')} />
            <RequirementItem met={requirements.noSequential} text={t('resetPassword.requirements.noSequential')} />
            <RequirementItem met={requirements.notCommon} text={t('resetPassword.requirements.notCommon')} />
        </div>
    );
};

export default ResetRequirementsList;
