import React from 'react';
import { useTranslation } from 'react-i18next';
import Modal from '@/components/shared/Modal';
import { Button } from '@/src/shared/components/ui/Button';

interface MarkAvailableDialogProps { isOpen: boolean; isSaving: boolean; onClose: () => void; onConfirm: () => void }

/** Asks the owner before a rented listing is shown to renters again. */
export const MarkAvailableDialog: React.FC<MarkAvailableDialogProps> = ({ isOpen, isSaving, onClose, onConfirm }) => {
  const { t } = useTranslation(['rental', 'common']);
  return (
    <Modal isOpen={isOpen} onClose={isSaving ? () => undefined : onClose} title={t('rental:status.markAsAvailable', 'Mark as Available')}>
      <p className="mb-6 text-center text-neutral-600">{t('rental:status.markAsAvailableDesc', 'This will make the property active and visible to renters again. The listing will show as available from today.')}</p>
      <div className="flex flex-wrap justify-center gap-3">
        <Button variant="outline" className="sm:min-h-[44px]" disabled={isSaving} onClick={onClose}>{t('common:cancel', 'Cancel')}</Button>
        <Button className="sm:min-h-[44px]" isLoading={isSaving} onClick={onConfirm}>{t('rental:status.markAsAvailable', 'Mark as Available')}</Button>
      </div>
    </Modal>
  );
};
