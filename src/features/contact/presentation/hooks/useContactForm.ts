/**
 * useContactForm Hook
 * Manages contact form state, validation, and submission
 */

import { useState, useCallback, useRef } from 'react';
import { validateEmail, validateName, sanitizeText } from '@/src/shared/utils/validation';
import { validateFullPhone } from '@/src/shared/components/ui/PhoneInput';
import type { ContactFormData, ContactFormErrors } from '../../domain/contact';
import { useFormDraft, useDraftAutosave } from '@/src/shared/hooks/useFormDraft';

const INITIAL_FORM_DATA: ContactFormData = {
  name: '',
  email: '',
  phone: '',
  subject: 'general',
  message: '',
};

const MESSAGE_MIN_LENGTH = 10;
const MESSAGE_MAX_LENGTH = 2000;

/**
 * @param draftKey where to keep an unsent message on this device (see
 *   formDraftKey); null or omitted keeps nothing.
 */
export function useContactForm(overrides?: Partial<ContactFormData>, draftKey: string | null = null) {
  const [blank] = useState<ContactFormData>(() => ({ ...INITIAL_FORM_DATA, ...overrides }));
  const draft = useFormDraft<ContactFormData>(draftKey);
  const [formData, setFormData] = useState<ContactFormData>(() => draft.restored ?? blank);
  const isDirty = useDraftAutosave(draft, formData, blank);
  // One send at a time: a double click lands here before the button re-renders disabled
  const sendingRef = useRef(false);
  const [errors, setErrors] = useState<ContactFormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
      const { name, value } = e.target;
      setFormData((prev) => ({ ...prev, [name]: value }));
      setErrors((prev) => ({ ...prev, [name]: undefined }));
      setSubmitError(null);
    },
    []
  );

  const handlePhoneChange = useCallback((fullPhone: string) => {
    setFormData((prev) => ({ ...prev, phone: fullPhone }));
    setErrors((prev) => ({ ...prev, phone: undefined }));
    setSubmitError(null);
  }, []);

  const validate = useCallback((): boolean => {
    const newErrors: ContactFormErrors = {};

    const nameResult = validateName(formData.name.trim());
    if (!nameResult.isValid) {
      newErrors.name = nameResult.error;
    }

    const emailResult = validateEmail(formData.email.trim());
    if (!emailResult.isValid) {
      newErrors.email = emailResult.error;
    }

    if (formData.phone) {
      const phoneErr = validateFullPhone(formData.phone, false);
      if (phoneErr) newErrors.phone = phoneErr;
    }

    if (!formData.subject) {
      newErrors.subject = 'Please select a subject';
    }

    const trimmedMessage = formData.message.trim();
    if (!trimmedMessage) {
      newErrors.message = 'Message is required';
    } else if (trimmedMessage.length < MESSAGE_MIN_LENGTH) {
      newErrors.message = `Message must be at least ${MESSAGE_MIN_LENGTH} characters`;
    } else if (trimmedMessage.length > MESSAGE_MAX_LENGTH) {
      newErrors.message = `Message cannot exceed ${MESSAGE_MAX_LENGTH} characters`;
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [formData]);

  const sanitizeFormData = useCallback(
    (): ContactFormData => ({
      name: sanitizeText(formData.name.trim()),
      email: formData.email.trim().toLowerCase(),
      phone: formData.phone.trim(),
      subject: formData.subject,
      message: sanitizeText(formData.message.trim()),
      adPage: formData.adPage,
      adPlacement: formData.adPlacement,
      adImageUrl: formData.adImageUrl,
    }),
    [formData]
  );

  const handleSubmit = useCallback(
    async (
      submitFn: (data: ContactFormData) => Promise<void>
    ) => {
      if (sendingRef.current || !validate()) return;

      sendingRef.current = true;
      setIsSubmitting(true);
      setSubmitError(null);

      try {
        const sanitized = sanitizeFormData();
        await submitFn(sanitized);
        draft.finish();
        setIsSuccess(true);
        setFormData(INITIAL_FORM_DATA);
      } catch (err) {
        setSubmitError(
          err instanceof Error
            ? err.message
            : 'Failed to send message. Please try again.'
        );
      } finally {
        sendingRef.current = false;
        setIsSubmitting(false);
      }
    },
    [validate, sanitizeFormData, draft]
  );

  /** Throw away the restored draft and start from the empty form */
  const discardDraft = useCallback(() => {
    draft.discard();
    setFormData(blank);
    setErrors({});
  }, [draft, blank]);

  const reset = useCallback(() => {
    draft.discard();
    setFormData(INITIAL_FORM_DATA);
    setErrors({});
    setIsSubmitting(false);
    setIsSuccess(false);
    setSubmitError(null);
  }, [draft]);

  const setField = useCallback(
    (name: keyof ContactFormData, value: string | undefined) => {
      setFormData((prev) => ({ ...prev, [name]: value }));
    },
    []
  );

  return {
    formData,
    errors,
    isSubmitting,
    isSuccess,
    submitError,
    handleChange,
    handlePhoneChange,
    handleSubmit,
    setField,
    reset,
    draftSavedAt: draft.restoredAt,
    discardDraft,
    /** Props for <FormLeaveGuard />: ask before leaving with an unsent message */
    leaveGuard: { dirty: isDirty, bypassRef: draft.stoppedRef, onDiscard: draft.finish },
  };
}
