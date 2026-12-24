import React, { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAppContext } from '@/src/app/providers/AppContext';
import { useFormDraft, useDraftAutosave } from '@/src/shared/hooks/useFormDraft';
import { formDraftKey } from '@/src/shared/utils/formDraftStorage';
import { inquiryProblem, type InquiryContact } from '../../domain/inquiry';

interface Options {
  /** Names the draft, e.g. `property-inquiry-<id>`. */
  draftId: string;
  /** Translation namespace of the messages (`property` or `agents`). */
  ns: 'property' | 'agents';
  defaults: { name: string; email: string; phone: string };
  /** Longest message accepted while typing; longer input is ignored. */
  maxMessage?: number;
  /** Sends the checked form; an Error's message is shown to the visitor. */
  send: (values: InquiryContact) => Promise<unknown>;
}

/**
 * An inquiry form: kept as a draft on this device until it is sent, checked
 * before sending (one message at a time), sent once even on a double submit.
 */
export function useInquiryForm({ draftId, ns, defaults, maxMessage, send }: Options) {
  const { t } = useTranslation([ns, 'common']);
  const userId = useAppContext().state.currentUser?.id;
  const [blank] = useState<InquiryContact>(() => ({
    buyerName: defaults.name,
    buyerEmail: defaults.email,
    buyerPhone: defaults.phone,
    message: '',
  }));
  const draft = useFormDraft<InquiryContact>(formDraftKey(draftId, userId));
  const [formData, setFormData] = useState<InquiryContact>(() => draft.restored ?? blank);
  const isDirty = useDraftAutosave(draft, formData, blank);
  const sendingRef = useRef(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const discardDraft = () => {
    draft.discard();
    setFormData(blank);
  };

  const setField = <K extends keyof InquiryContact>(name: K, value: InquiryContact[K]) =>
    setFormData(prev => ({ ...prev, [name]: value }));

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    if (maxMessage !== undefined && name === 'message' && value.length > maxMessage) return;
    setFormData(prev => ({ ...prev, [name]: value }));
    setError(null);
  };

  const messages: Record<string, string> = {
    nameRequired: t(`${ns}:inquiry.nameRequired`, 'Name is required'),
    validEmailRequired: t(`${ns}:inquiry.validEmailRequired`, 'Valid email is required'),
    messageRequired: t(`${ns}:inquiry.messageRequired`, 'Message is required'),
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const problem = inquiryProblem(formData);
    if (problem) {
      setError(messages[problem]);
      return;
    }
    if (sendingRef.current) return;
    sendingRef.current = true;
    setIsSubmitting(true);
    try {
      await send(formData);
      draft.finish();
      setSuccess(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : t(`${ns}:inquiry.sendError`, 'Failed to send inquiry. Please try again.'));
    } finally {
      sendingRef.current = false;
      setIsSubmitting(false);
    }
  };

  return {
    formData, setFormData, setField, handleChange, handleSubmit,
    isDirty, draft, discardDraft, isSubmitting, success, error, setError,
  };
}

export type InquiryForm = ReturnType<typeof useInquiryForm>;
