import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Property } from '@/src/shared/types/models';
import DraftRestoredNotice from '@/src/shared/components/ui/DraftRestoredNotice';
import FormLeaveGuard from '@/src/shared/components/forms/FormLeaveGuard';
import SubmitShortcutHint from '@/src/shared/components/forms/SubmitShortcutHint';
import { handleFormEnterKey } from '@/src/shared/utils/formEnterKey';
import type { VillaBookingState } from '../../hooks/booking/useVillaBooking';
import BookingVillaSummary from './BookingVillaSummary';
import BookingStayFields from './BookingStayFields';
import BookingContactFields from './BookingContactFields';
import BookingDisclaimer from './BookingDisclaimer';
import { BOOKING_PRIMARY_BUTTON_STYLE } from './bookingStyles';

interface Props { b: VillaBookingState; property: Property; isOpen: boolean }

/** The request form: villa summary, error, draft notice, fields, send and fine print. */
const BookingForm: React.FC<Props> = ({ b, property, isOpen }) => {
  const { t } = useTranslation(['villas']);
  return (
    <>
      <BookingVillaSummary property={property} isForRent={b.isForRent} />

      {b.error && (
        <div className="mb-4 px-3.5 py-3 rounded-xl" style={{ background: 'rgba(255,59,48,0.08)' }}>
          <p className="text-[13px] text-[#d70015]">{b.error}</p>
        </div>
      )}

      <FormLeaveGuard dirty={isOpen && b.isDirty} bypassRef={b.draft.stoppedRef} onDiscard={b.draft.finish} />

      <DraftRestoredNotice savedAt={b.draft.restoredAt} onDiscard={b.discardDraft} className="mb-4" />

      <form onSubmit={b.handleSubmit} className="space-y-5" onKeyDown={handleFormEnterKey}>
        {b.isForRent && <BookingStayFields b={b} property={property} />}
        <BookingContactFields b={b} />

        <button
          type="submit"
          disabled={b.isSubmitting}
          className="w-full py-3.5 px-4 rounded-2xl font-semibold text-[16px] text-white disabled:opacity-40 transition-transform active:scale-[0.98] flex items-center justify-center gap-2"
          style={BOOKING_PRIMARY_BUTTON_STYLE}
        >
          {b.isSubmitting ? (
            <>
              <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              {t('villas:booking.sending', 'Sending…')}
            </>
          ) : (
            b.isForRent ? t('villas:booking.submit', 'Request booking') : t('villas:booking.enquire', 'Request Details')
          )}
        </button>

        {/* Quiet legal fine print */}
        <div className="pt-1"><BookingDisclaimer /></div>
        <SubmitShortcutHint className="mt-2" />
      </form>
    </>
  );
};

export default BookingForm;
