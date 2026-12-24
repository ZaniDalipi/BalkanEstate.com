import React, { useId } from 'react';
import { createPortal } from 'react-dom';
import type { Property } from '@/src/shared/types/models';
import { useBookingDialog } from '../hooks/booking/useBookingDialog';
import { useVillaBooking } from '../hooks/booking/useVillaBooking';
import BookingHeader from './booking/BookingHeader';
import BookingSuccess from './booking/BookingSuccess';
import BookingForm from './booking/BookingForm';

interface VillaBookingModalProps {
  property: Property;
  isOpen: boolean;
  onClose: () => void;
  defaultName?: string;
  defaultEmail?: string;
  defaultPhone?: string;
}

/**
 * Booking-style "Request to Book" for luxury villas. This is a request only:
 * BalkanEstate takes no payment and is not a party to the stay — the host
 * receives the request (with the guest's phone) and calls the guest back to
 * confirm. The liability disclaimer is shown before submit and on success.
 */
const VillaBookingModal: React.FC<VillaBookingModalProps> = ({
  property,
  isOpen,
  onClose,
  defaultName = '',
  defaultEmail = '',
  defaultPhone = '',
}) => {
  const b = useVillaBooking(property, isOpen, { name: defaultName, email: defaultEmail, phone: defaultPhone });
  const { dialogRef, mounted } = useBookingDialog(isOpen, onClose);
  const titleId = useId();

  if (!isOpen || !mounted) return null;

  return createPortal(
    <>
      <style>{`
        @keyframes vbk-fade { from { opacity:0 } to { opacity:1 } }
        @keyframes vbk-pop { from { opacity:0; transform: scale(0.97) translateY(12px) } to { opacity:1; transform: scale(1) translateY(0) } }
      `}</style>
      <div
        className="fixed inset-0 z-[99999] flex items-end sm:items-center justify-center p-0 sm:p-4"
        style={{ backgroundColor: 'rgba(0,0,0,0.28)', backdropFilter: 'blur(14px) saturate(120%)', WebkitBackdropFilter: 'blur(14px) saturate(120%)', animation: 'vbk-fade 0.25s ease-out' }}
        onClick={(e) => { e.stopPropagation(); onClose(); }}
        onMouseDown={(e) => e.stopPropagation()}
        onKeyDown={(e) => e.stopPropagation()}
      >
        <div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          className="w-full sm:max-w-[440px] sm:rounded-2xl rounded-t-[28px] max-h-[92vh] overflow-y-auto overscroll-contain"
          style={{
            fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", Inter, sans-serif',
            background: 'rgba(255,255,255,0.96)',
            backdropFilter: 'blur(40px) saturate(180%)',
            WebkitBackdropFilter: 'blur(40px) saturate(180%)',
            boxShadow: '0 24px 70px rgba(0,0,0,0.28), 0 2px 8px rgba(0,0,0,0.10), inset 0 1px 0 rgba(255,255,255,0.7)',
            animation: 'vbk-pop 0.34s cubic-bezier(0.32,0.72,0,1)',
          }}
          onClick={e => e.stopPropagation()}
        >
          <BookingHeader titleId={titleId} title={property.title} isForRent={b.isForRent} onClose={onClose} />
          <div className="px-6 py-5">
            {b.success
              ? <BookingSuccess isForRent={b.isForRent} phone={b.form.phone} onClose={onClose} />
              : <BookingForm b={b} property={property} isOpen={isOpen} />}
          </div>
        </div>
      </div>
    </>,
    document.body,
  );
};

export default VillaBookingModal;
