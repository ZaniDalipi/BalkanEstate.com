import React from 'react';
import { useTranslation } from 'react-i18next';
import Modal from '@/src/shared/components/classic/Modal';
import type { Property } from '@/src/shared/types/models';
import { useComparisonRows } from '../hooks/useComparisonRows';
import CompareCards from './modal/CompareCards';
import CompareTable from './modal/CompareTable';

interface ComparisonModalProps {
    isOpen: boolean;
    onClose: () => void;
    properties: Property[];
    onRemove?: (id: string) => void;
    onViewProperty?: (property: Property) => void;
}

/** The picked homes side by side, with each row's best value marked. */
const ComparisonModal: React.FC<ComparisonModalProps> = ({ isOpen, onClose, properties, onRemove, onViewProperty }) => {
    const { t } = useTranslation(['property']);
    const rows = useComparisonRows(properties);

    if (properties.length === 0) return null;

    const actions = { onClose, onRemove, onViewProperty };
    return (
        <Modal isOpen={isOpen} onClose={onClose} size="5xl" title={t('property:comparison.title')}>
            {/* Mobile + Tablet card layout */}
            <CompareCards properties={properties} rows={rows} actions={actions} />

            {/* Desktop table layout */}
            <CompareTable properties={properties} rows={rows} actions={actions} />
        </Modal>
    );
};

export default ComparisonModal;
