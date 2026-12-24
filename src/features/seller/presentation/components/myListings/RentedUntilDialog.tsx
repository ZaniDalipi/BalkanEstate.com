/** Marking a rental as let, optionally until a date (today or later). */
import React from 'react';
import { useTranslation } from 'react-i18next';
import Modal from '@/src/shared/components/classic/Modal';
import { CANCEL_BUTTON } from './ConfirmListingDialog';

interface Props {
    isOpen: boolean;
    until: string;
    error: string | null;
    onUntil: (date: string) => void;
    onClose: () => void;
    onConfirm: () => void;
}

export const RentedUntilDialog: React.FC<Props> = ({ isOpen, until, error, onUntil, onClose, onConfirm }) => {
    const { t } = useTranslation(['rental', 'common']);
    return (
        <Modal isOpen={isOpen} onClose={onClose} title={t('rental:status.markAsRented')}>
            <div className="space-y-4">
                <p className="text-neutral-600 text-center text-sm">{t('rental:status.markAsRentedDesc')}</p>
                <div>
                    <label htmlFor="rented-until" className="block text-sm font-medium text-neutral-700 mb-1">{t('rental:status.rentedUntilLabel')}</label>
                    <input
                        id="rented-until"
                        type="date"
                        value={until}
                        onChange={(e) => onUntil(e.target.value)}
                        min={new Date().toISOString().split('T')[0]}
                        aria-invalid={error ? true : undefined}
                        aria-describedby={error ? 'rented-until-error' : undefined}
                        className={`w-full min-h-[44px] px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary focus:border-primary text-sm ${error ? 'border-red-400' : 'border-neutral-300'}`}
                    />
                    {error && <p id="rented-until-error" role="alert" className="text-xs text-red-600 mt-1">{error}</p>}
                    <p className="text-xs text-neutral-400 mt-1">{t('rental:status.leaveEmptyHint')}</p>
                </div>
                <div className="flex justify-center gap-4 pt-2">
                    <button onClick={onClose} className={CANCEL_BUTTON}>{t('common:cancel')}</button>
                    <button onClick={onConfirm} className="px-6 py-2 bg-primary text-white font-semibold rounded-lg hover:bg-primary">{t('rental:status.markAsRented')}</button>
                </div>
            </div>
        </Modal>
    );
};
