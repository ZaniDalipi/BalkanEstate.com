import { useState } from 'react';
import { useAppContext } from '@/src/app/providers/AppContext';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { conversationActions, openConversation as startConversation, sendMessage } from '@/src/features/messaging';
import type { Agent } from '@/src/shared/types/models';
import {
  agentSellerId, appraisalMessage, consultationMessage, EMPTY_APPRAISAL, EMPTY_CONSULTATION,
  type AppraisalFormData, type ConsultationFormData,
} from '../../../domain/agentProfile';
import { dialogActions } from '@/src/app/store/dialogsStore';

/**
 * Reaching the agent: a conversation, an appraisal or consultation request
 * (sent as the conversation's first message), the market report and the
 * inquiry. Each needs an account, except the report; each ends in the inbox.
 */
export function useAgentOutreach(agent: Agent) {
  const { state } = useAppContext();
  const [showAppraisalModal, setShowAppraisalModal] = useState(false);
  const [showConsultationModal, setShowConsultationModal] = useState(false);
  const [showMarketReportModal, setShowMarketReportModal] = useState(false);
  const [showInquiryModal, setShowInquiryModal] = useState(false);
  const [appraisalForm, setAppraisalForm] = useState<AppraisalFormData>(EMPTY_APPRAISAL);
  const [consultationForm, setConsultationForm] = useState<ConsultationFormData>(EMPTY_CONSULTATION);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const signedIn = () => {
    if (!state.isAuthenticated) dialogActions.openAuth();
    return state.isAuthenticated;
  };

  /** Opens the conversation (with a first message when given) and goes to the inbox. */
  const openConversation = async (message?: string) => {
    const sellerId = agentSellerId(agent);
    if (!sellerId) throw new Error('Unable to identify agent');
    const conversation = await startConversation({ sellerId });
    if (message) await sendMessage(conversation.id, { text: message });
    conversationActions.setActive(conversation.id);
    navigate(paths.inbox());
  };

  const handleContactAgent = async () => {
    if (!signedIn()) return;
    try {
      await openConversation();
    } catch {
      // Nothing to show: the user stays on the profile.
    }
  };

  const submitRequest = async (e: React.FormEvent, message: string, done: () => void) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await openConversation(message);
      done();
    } catch {
      // The dialog stays open with what was typed.
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmitAppraisal = (e: React.FormEvent) => submitRequest(e, appraisalMessage(appraisalForm), () => {
    setShowAppraisalModal(false);
    setAppraisalForm(EMPTY_APPRAISAL);
  });
  const handleSubmitConsultation = (e: React.FormEvent) => submitRequest(e, consultationMessage(consultationForm), () => {
    setShowConsultationModal(false);
    setConsultationForm(EMPTY_CONSULTATION);
  });

  return {
    showAppraisalModal, setShowAppraisalModal,
    showConsultationModal, setShowConsultationModal,
    showMarketReportModal, setShowMarketReportModal,
    showInquiryModal, setShowInquiryModal,
    appraisalForm, setAppraisalForm,
    consultationForm, setConsultationForm,
    isSubmitting,
    handleContactAgent,
    handleRequestAppraisal: () => { if (signedIn()) setShowAppraisalModal(true); },
    handleScheduleConsultation: () => { if (signedIn()) setShowConsultationModal(true); },
    handleSubmitAppraisal,
    handleSubmitConsultation,
    handleRequestMarketReport: () => setShowMarketReportModal(true),
    handleMarketReportContact: () => {
      setShowMarketReportModal(false);
      setShowInquiryModal(true);
    },
  };
}
