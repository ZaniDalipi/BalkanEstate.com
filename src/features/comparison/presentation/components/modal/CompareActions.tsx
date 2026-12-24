import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Property } from '@/src/shared/types/models';
import { XMarkIcon } from '@/src/shared/icons';

interface CompareActionsProps {
    property: Property;
    onClose: () => void;
    onRemove?: (id: string) => void;
    onViewProperty?: (property: Property) => void;
}

/** View this home (and close the comparison), or take it out of the comparison. */
const CompareActions: React.FC<CompareActionsProps> = ({ property: p, onClose, onRemove, onViewProperty }) => {
    const { t } = useTranslation(['property']);
    return (
        <div className="flex gap-2 mt-3">
            {onViewProperty && (
                <button
                    onClick={() => { onViewProperty(p); onClose(); }}
                    className="flex-1 py-1.5 text-xs font-semibold text-primary border border-primary/30 rounded-lg hover:bg-primary/5 transition-colors"
                >
                    {t('property:comparison.viewProperty', 'View')}
                </button>
            )}
            {onRemove && (
                <button
                    onClick={() => onRemove(p.id)}
                    className="p-1.5 text-neutral-400 border border-neutral-200 rounded-lg hover:bg-red-50 hover:border-red-200 hover:text-red-500 transition-colors"
                    aria-label={t('property:comparison.removeFromComparison', 'Remove')}
                >
                    <XMarkIcon className="w-3.5 h-3.5" />
                </button>
            )}
        </div>
    );
};

export default CompareActions;
