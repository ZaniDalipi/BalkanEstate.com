import React, { useId, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import type { Agent } from '@/types';
import DialogButtons from '@/src/shared/components/ui/DialogButtons';
import DialogFrame from '@/src/shared/components/ui/DialogFrame';
import DraftRestoredNotice from '@/src/shared/components/ui/DraftRestoredNotice';
import { focusFirstMistake } from '@/src/shared/utils/focusFirstMistake';
import { useConsultationForm } from '../../hooks/useConsultationForm';
import ConsultationFields from './ConsultationFields';
import { useAskBeforeClosingDraft } from '@/src/shared/hooks/useAskBeforeClosingDraft';

interface Props {
  agent: Agent;
  /** The agent looking at their own page: there is nobody to ask. */
  ownProfile: boolean;
  onClose: () => void;
}

/** Asks an agent for a consultation; the request arrives as a message in their inbox. */
const ConsultationDialog: React.FC<Props> = ({ agent, ownProfile, onClose }) => {
  const { t } = useTranslation(['agents']);
  const formId = useId();
  const element = useRef<HTMLFormElement>(null);
  const { form, filledIn, change, errors, problem, sending, submit, restoredAt, startOver } = useConsultationForm(agent, ownProfile, onClose);
  const { requestClose, question } = useAskBeforeClosingDraft(filledIn && !sending, startOver, onClose);

  const send = async (event: React.FormEvent) => {
    event.preventDefault();
    // Once the reasons are shown: to the first of them
    if (!(await submit())) requestAnimationFrame(() => focusFirstMistake(element.current));
  };

  return (
    <DialogFrame compact busy={sending} onClose={requestClose} subtitle={agent.name}
      title={t('profilePage.consultationModal.title', 'Schedule Consultation')}
      footer={<DialogButtons onCancel={requestClose} form={formId} saving={sending} problem={problem}
        saveLabel={t('profilePage.consultationModal.scheduleConsultation', 'Schedule Consultation')}
        savingLabel={t('profilePage.consultationModal.scheduling', 'Scheduling...')} />}>
      <form ref={element} id={formId} noValidate onSubmit={(e) => void send(e)} className="space-y-4">
        <DraftRestoredNotice savedAt={restoredAt} onDiscard={startOver} />
        <ConsultationFields form={form} errors={errors} onChange={change} disabled={sending} />
        {question}
      </form>
    </DialogFrame>
  );
};

export default ConsultationDialog;
