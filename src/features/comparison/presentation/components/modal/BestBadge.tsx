import React from 'react';
import { useTranslation } from 'react-i18next';

/** The green "Best" pill next to a row's best value. */
const BestBadge: React.FC = () => {
    const { t } = useTranslation(['property']);
    return (
        <span className="ml-1.5 inline-block px-1.5 py-0.5 text-[10px] font-bold bg-emerald-500 text-white rounded-full uppercase tracking-wide align-middle">
            {t('property:comparison.best', 'Best')}
        </span>
    );
};

export default BestBadge;
