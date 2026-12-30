import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Agent } from '@/types';
import { useAppContext } from '@/context/AppContext';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { sendMessage } from '@/src/features/conversations';
import { errorStatus } from '@/src/shared/api/apiErrors';
import { useFieldCheckText } from '@/src/shared/components/forms/useFieldCheckText';
import { useDraftAutosave, useFormDraft } from '@/src/shared/hooks/useFormDraft';
import { useSubmitGuard } from '@/src/shared/hooks/useSubmitGuard';
import { formDraftKey } from '@/src/shared/utils/formDraftStorage';
import {
  changeConsultation, checkConsultation, consultationMessage, EMPTY_CONSULTATION, failureOf,
  type ConsultationFailure, type ConsultationField, type ConsultationForm,
} from '../../domain/consultation';

/** The consultation form: what was chosen (kept on this device until sent), what is wrong with it, and sending it. */
export function useConsultationForm(agent: Agent, ownProfile: boolean, onSent: () => void) {
  const { t } = useTranslation(['agents']);
  const { state, dispatch, createConversation } = useAppContext();
  const checkText = useFieldCheckText();
  const { run, isSubmitting } = useSubmitGuard();
  const agentId = String(agent.userId || agent.agentId || agent.id || '');
  const draft = useFormDraft<ConsultationForm>(formDraftKey(`consultation-${agentId}`, state.currentUser?.id));
  const [form, setForm] = useState(() => changeConsultation(EMPTY_CONSULTATION, draft.restored ?? {}, new Date()));
  const [errors, setErrors] = useState<Partial<Record<ConsultationField, string>>>({});
  const [failure, setFailure] = useState<ConsultationFailure>();
  const filledIn = useDraftAutosave(draft, form, EMPTY_CONSULTATION);

  const change = (next: Partial<ConsultationForm>) => {
    setForm((current) => changeConsultation(current, next, new Date()));
    setErrors((current) => ({ ...current, ...Object.fromEntries(Object.keys(next).map((field) => [field, undefined])) }));
    setFailure(undefined);
  };

  const startOver = () => {
    draft.discard();
    setForm(EMPTY_CONSULTATION);
    setErrors({});
  };

  const send = async (): Promise<void> => {
    try {
      const conversation = await createConversation({ sellerId: agentId });
      await sendMessage(conversation.id, { text: consultationMessage(form) });
      draft.finish();
      dispatch({ type: 'SET_ACTIVE_CONVERSATION', payload: conversation.id });
      navigate(paths.inbox());
      onSent();
    } catch (error) {
      setFailure(failureOf(errorStatus(error)));
    }
  };

  /** Resolves to false when something has to be put right first. */
  const submit = async (): Promise<boolean> => {
    const wrong = checkConsultation(form, new Date());
    setErrors(Object.fromEntries(wrong.map(([field, check]) => [field, checkText(check)])));
    setFailure(ownProfile ? 'ownProfile' : undefined);
    if (wrong.length > 0) return false;
    if (!ownProfile) await run(send);
    return true;
  };

  const problems: Record<ConsultationFailure, string> = {
    ownProfile: t('profilePage.consultationModal.ownProfile', 'This is your own profile, so there is nobody to send the request to.'),
    agentUnavailable: t('profilePage.consultationModal.agentUnavailable', 'This agent cannot receive messages right now. Try calling instead.'),
    tooMany: t('profilePage.consultationModal.tooMany', 'Too many requests in a short time. Wait a minute and try again.'),
    sendFailed: t('profilePage.consultationModal.sendFailed', 'Your request was not sent. Check your connection and try again; what you entered is still here.'),
  };

  return { form, filledIn, change, errors, problem: failure && problems[failure], sending: isSubmitting, submit, restoredAt: draft.restoredAt, startOver };
}
