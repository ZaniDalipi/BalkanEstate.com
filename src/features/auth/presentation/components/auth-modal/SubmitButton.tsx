import React from 'react';
import { useTranslation } from 'react-i18next';

/** The form's main button, with a spinner while it sends. */
const SubmitButton: React.FC<{ isLoading: boolean; label: string }> = ({ isLoading, label }) => {
    const { t } = useTranslation(['common']);
    return (
        <button
            type="submit"
            disabled={isLoading}
            className="w-full mt-4 py-4 px-6 landscape:col-span-2 landscape:mt-1 landscape:py-2.5 rounded-2xl text-base landscape:text-sm font-bold text-white
                       bg-primary hover:bg-primary-dark
                       shadow-lg   hover:shadow-md  
                       transition-all duration-300 hover:scale-[1.02] active:scale-[0.98]
                       disabled:opacity-50 disabled:hover:scale-100 disabled:cursor-not-allowed"
        >
            {isLoading ? (
                <span className="flex items-center justify-center gap-2">
                    <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    {t('common:loading')}
                </span>
            ) : label}
        </button>
    );
};

export default SubmitButton;
