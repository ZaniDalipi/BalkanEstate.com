import React from 'react';
import { useTranslation } from 'react-i18next';
import Modal from '@/src/shared/components/classic/Modal';
import { isRentedUntilInPast, todayIso } from '../../../domain/rentalStatus';
import type { RentalStatus } from './useRentalStatus';

const CANCEL = 'px-6 py-2 border border-neutral-300 text-neutral-700 font-semibold rounded-lg hover:bg-neutral-100';
const FIELD = 'w-full px-3 py-2 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary text-sm';
const LABEL = 'block text-sm font-medium text-neutral-700 mb-1';

/** The owner's "Mark as rented" form and "Mark as available" confirmation. */
const RentalStatusModals: React.FC<{ rental: RentalStatus }> = ({ rental }) => {
  const { t } = useTranslation(['rental', 'common']);
  const { form } = rental;
  const inPast = isRentedUntilInPast(form.rentedUntilDate);

  return (
    <>
      <Modal isOpen={rental.showRentedModal} onClose={rental.closeRentedModal} title={t('rental:status.markAsRented')}>
        <div className="space-y-4">
          <p className="text-neutral-600 text-center text-sm">{t('rental:status.markAsRentedDesc')}</p>
          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-1">{t('rental:status.rentedUntilLabel')}</label>
            <input
              type="date"
              value={form.rentedUntilDate}
              onChange={(e) => form.setRentedUntilDate(e.target.value)}
              min={todayIso()}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary focus:border-primary text-sm ${inPast ? 'border-red-400 bg-red-50' : 'border-neutral-300'}`}
            />
            {inPast ? (
              <p className="text-xs text-red-500 mt-1">{t('rental:status.dateInPastError')}</p>
            ) : (
              <p className="text-xs text-neutral-400 mt-1">{t('rental:status.leaveEmptyHint')}</p>
            )}
          </div>
          <div>
            <label className={LABEL}>{t('rental:status.tenantNameLabel')}</label>
            <input type="text" value={form.tenantName} onChange={(e) => form.setTenantName(e.target.value)} placeholder={t('rental:status.tenantNamePlaceholder')} className={FIELD} />
            <p className="text-xs text-neutral-400 mt-1">{t('rental:status.tenantNameHint')}</p>
          </div>
          <div>
            <label className={LABEL}>{t('rental:status.rentalNotesLabel')}</label>
            <textarea value={form.rentalNotes} onChange={(e) => form.setRentalNotes(e.target.value)} placeholder={t('rental:status.rentalNotesPlaceholder')} rows={2} className={`${FIELD} resize-none`} />
          </div>
          <div className="flex justify-center gap-4 pt-2">
            <button onClick={rental.closeRentedModal} className={CANCEL}>{t('common:cancel')}</button>
            <button
              onClick={rental.markAsRented}
              disabled={inPast}
              className="px-6 py-2 bg-orange-500 text-white font-semibold rounded-lg hover:bg-orange-600 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {t('rental:status.markAsRented')}
            </button>
          </div>
        </div>
      </Modal>

      <Modal isOpen={rental.showAvailableConfirm} onClose={rental.closeAvailableConfirm} title={t('rental:status.markAsAvailable')}>
        <p className="text-neutral-600 mb-6 text-center">{t('rental:status.markAsAvailableDesc')}</p>
        <div className="flex justify-center gap-4">
          <button onClick={rental.closeAvailableConfirm} className={CANCEL}>{t('common:cancel')}</button>
          <button onClick={rental.markAsAvailable} className="px-6 py-2 bg-primary text-white font-semibold rounded-lg hover:bg-primary">{t('rental:status.markAsAvailable')}</button>
        </div>
      </Modal>
    </>
  );
};

export default RentalStatusModals;
