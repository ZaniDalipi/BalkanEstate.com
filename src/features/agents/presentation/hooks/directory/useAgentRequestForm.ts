import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAppContext } from '@/context/AppContext';
import { sendAgentRequest } from '../../../data/agentApi';

export interface AgentRequestForm {
  email: string;
  phone: string;
  location: string;
  propertyDescription: string;
}

const EMPTY: AgentRequestForm = { email: '', phone: '', location: '', propertyDescription: '' };
const SUCCESS_MS = 5000;

/** "Find me an agent": the form, sending it, and the thank-you shown for 5 s (an alert if it fails). */
export function useAgentRequestForm() {
  const { t } = useTranslation(['agents', 'common']);
  const { dispatch } = useAppContext();
  const [form, setForm] = useState<AgentRequestForm>(EMPTY);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const update = (field: keyof AgentRequestForm, value: string) => setForm(prev => ({ ...prev, [field]: value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await sendAgentRequest(form);
      setSent(true);
      setForm(EMPTY);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setSent(false), SUCCESS_MS);
    } catch {
      dispatch({
        type: 'SHOW_ALERT',
        payload: {
          type: 'error',
          title: t('common:error', 'Error'),
          message: t('common:errors.genericError', 'An error occurred. Please try again later.'),
        },
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return { form, update, isSubmitting, sent, submit };
}
