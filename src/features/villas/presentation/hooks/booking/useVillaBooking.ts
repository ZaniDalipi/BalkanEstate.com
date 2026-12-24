import { useEffect, useMemo, useRef, useState } from 'react';
import type React from 'react';
import { useTranslation } from 'react-i18next';
import { useAppContext } from '@/src/app/providers/AppContext';
import { useFormDraft, useDraftAutosave } from '@/src/shared/hooks/useFormDraft';
import { formDraftKey } from '@/src/shared/utils/formDraftStorage';
import { sendPropertyInquiry } from '@/src/features/inquiries';
import type { Property } from '@/src/shared/types/models';
import {
  blankBookingForm, bookingEstimate, bookingInquiryMessage, bookingProblem, checkOutAfter,
  isBookingForRent, nightsBetween, type BookingTranslate, type VillaBookingForm,
} from '../../../domain/villaBooking';

interface Defaults { name: string; email: string; phone: string }

/** Form state, the on-device draft, the checks and the send for the villa booking request. */
export function useVillaBooking(property: Property, isOpen: boolean, defaults: Defaults) {
  const { t } = useTranslation(['villas', 'common']);
  const tr: BookingTranslate = (key, fallback) => t(key, fallback);
  const isForRent = isBookingForRent(property);
  const userId = useAppContext().state.currentUser?.id;
  const [blank] = useState(() => blankBookingForm(defaults.name, defaults.email, defaults.phone));
  // An unsent request is kept on this device until it is sent
  const draft = useFormDraft<VillaBookingForm>(formDraftKey(`villa-booking-${property.id}`, userId));
  const [form, setForm] = useState(() => draft.restored ?? blank);
  const isDirty = useDraftAutosave(draft, form, blank);
  const sendingRef = useRef(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Reset when reopened
  useEffect(() => {
    if (isOpen) {
      setSuccess(false);
      setError(null);
    }
  }, [isOpen]);

  const nights = useMemo(() => nightsBetween(form.checkIn, form.checkOut), [form.checkIn, form.checkOut]);
  const estimateTotal = bookingEstimate(property, nights);

  const update = <K extends keyof VillaBookingForm>(key: K, value: VillaBookingForm[K]) => {
    setForm(prev => ({ ...prev, [key]: value }));
    setError(null);
  };

  const setCheckIn = (value: string) => {
    update('checkIn', value);
    const pushed = checkOutAfter(value, form.checkOut);
    if (pushed) update('checkOut', pushed);
  };

  const discardDraft = () => {
    draft.discard();
    setForm(blank);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const problem = bookingProblem(form, isForRent, nights, tr);
    if (problem) { setError(problem); return; }

    if (sendingRef.current) return;
    sendingRef.current = true;
    setIsSubmitting(true);
    try {
      await sendPropertyInquiry({
        propertyId: property.id,
        buyerName: form.name.trim(),
        buyerEmail: form.email.trim(),
        buyerPhone: form.phone.trim() || undefined,
        message: bookingInquiryMessage(property, form, isForRent, nights, tr),
      });
      draft.finish();
      setSuccess(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : t('villas:booking.sendError', 'Could not send your request. Please try again.'));
    } finally {
      sendingRef.current = false;
      setIsSubmitting(false);
    }
  };

  return {
    isForRent, form, update, setCheckIn, nights, estimateTotal, showEstimate: estimateTotal > 0,
    isSubmitting, success, error, handleSubmit, draft, isDirty, discardDraft,
  };
}

export type VillaBookingState = ReturnType<typeof useVillaBooking>;
