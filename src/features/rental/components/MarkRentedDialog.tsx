import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import Modal from '@/components/shared/Modal';
import { DateInput } from '@/src/shared/components/forms/DateInput';
import { Button } from '@/src/shared/components/ui/Button';
import { useAskBeforeClosing } from '@/src/shared/hooks/useAskBeforeClosing';
import { isoDay } from '@/src/shared/utils/calendarDays';

export interface RentedDetails { until: string; tenantName: string; notes: string }

interface MarkRentedDialogProps {
  onClose: () => void;
  onSave: (details: RentedDetails) => void;
  isSaving?: boolean;
  /** Also asks who rents it, for the rental history. */
  withTenant?: boolean;
}

const EMPTY: RentedDetails = { until: '', tenantName: '', notes: '' };
const FIELD = 'w-full px-3 py-2 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary text-base sm:text-sm';
const LABEL = 'block text-sm font-medium text-neutral-700 mb-1';
const HINT = 'text-xs text-neutral-500 mt-1';

/** Until when a listing is rented. Show it only while it is needed: what was typed lives as long as the dialog. */
export const MarkRentedDialog: React.FC<MarkRentedDialogProps> = ({ onClose, onSave, isSaving = false, withTenant = false }) => {
  const { t } = useTranslation(['rental', 'common']);
  const [details, setDetails] = useState(EMPTY);
  const edit = (change: Partial<RentedDetails>) => setDetails((before) => ({ ...before, ...change }));
  const { requestClose, question } = useAskBeforeClosing(Object.values(details).some(Boolean), onClose);
  const title = t('rental:status.markAsRented', 'Mark as Rented');

  return (
    <>
      {question}
      <Modal isOpen onClose={isSaving ? () => undefined : requestClose} title={title}>
        <form className="space-y-4 p-0.5" onSubmit={(event) => { event.preventDefault(); if (!isSaving) onSave(details); }}>
          <p className="text-center text-sm text-neutral-600">{t('rental:status.markAsRentedDesc', 'Set the rental end date so tenants and visitors can see when the property becomes available again.')}</p>
          <div>
            <label htmlFor="rented-until" className={LABEL}>{t('rental:status.rentedUntilLabel', 'Rented Until')}</label>
            <DateInput id="rented-until" value={details.until} min={isoDay(new Date())} onChange={(until) => edit({ until })} className={FIELD} aria-describedby="rented-until-hint" />
            <p id="rented-until-hint" className={HINT}>{t('rental:status.leaveEmptyHint', 'Leave empty if the rental period is indefinite.')}</p>
          </div>
          {withTenant && (
            <>
              <div>
                <label htmlFor="rented-tenant" className={LABEL}>{t('rental:status.tenantNameLabel', 'Tenant Name')}</label>
                <input id="rented-tenant" type="text" value={details.tenantName} onChange={(event) => edit({ tenantName: event.target.value })} placeholder={t('rental:status.tenantNamePlaceholder', 'e.g. John Smith')} className={`${FIELD} min-h-[44px]`} />
                <p className={HINT}>{t('rental:status.tenantNameHint', 'Optional. Only visible to you.')}</p>
              </div>
              <div>
                <label htmlFor="rented-notes" className={LABEL}>{t('rental:status.rentalNotesLabel', 'Notes')}</label>
                <textarea id="rented-notes" rows={2} value={details.notes} onChange={(event) => edit({ notes: event.target.value })} placeholder={t('rental:status.rentalNotesPlaceholder', 'e.g. Monthly payment on the 1st, deposit paid...')} className={`${FIELD} resize-none`} />
              </div>
            </>
          )}
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Button type="button" variant="outline" className="sm:min-h-[44px]" disabled={isSaving} onClick={requestClose}>{t('common:cancel', 'Cancel')}</Button>
            <Button type="submit" className="sm:min-h-[44px]" isLoading={isSaving}>{title}</Button>
          </div>
        </form>
      </Modal>
    </>
  );
};
