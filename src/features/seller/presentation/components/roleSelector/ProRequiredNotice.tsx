/** Shown instead of the allowance when the role needs a Pro plan. */
import React from 'react';
import { useTranslation } from 'react-i18next';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';

const ProRequiredNotice: React.FC = () => {
    const { t } = useTranslation(['seller']);
    return (
        <div className="space-y-2">
            <div className="p-3 glass-fieldset border-red-200 rounded-lg">
                <p className="text-xs text-red-600 font-medium mb-1">
                    {t('seller:roleSelector.proRequired.title')}
                </p>
                <p className="text-xs text-red-600">
                    {t('seller:roleSelector.proRequired.description')}
                </p>
            </div>
            <button
                type="button"
                className="w-full px-3 py-2 bg-gradient-to-r from-amber-400 to-orange-500 text-white text-sm font-semibold rounded-lg hover:from-amber-500 hover:to-orange-600 transition-all"
                onClick={(e) => {
                    e.stopPropagation();
                    navigate(paths.pricing());
                }}
            >
                {t('seller:roleSelector.proRequired.button')}
            </button>
        </div>
    );
};

export default ProRequiredNotice;
