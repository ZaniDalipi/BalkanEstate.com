import React, { useId } from 'react';
import DialogButtons from '@/src/shared/components/ui/DialogButtons';
import DialogFrame from '@/src/shared/components/ui/DialogFrame';
import { useAskBeforeClosing } from '@/src/shared/hooks/useAskBeforeClosing';
import { useChangedSinceOpen } from '@/src/shared/hooks/useChangedSinceOpen';

interface Props {
  title: string;
  subtitle?: string;
  saveLabel: string;
  /** Everything in the form: closing asks first once it differs from when the form opened. */
  content: unknown;
  isSending: boolean;
  failure?: string;
  onSubmit: () => void;
  onClose: () => void;
  children: React.ReactNode;
}

/** The window around every invoice form. */
export const FormDialog: React.FC<Props> = ({ title, subtitle, saveLabel, content, isSending, failure, onSubmit, onClose, children }) => {
  const form = useId();
  const { changed } = useChangedSinceOpen(content);
  const { requestClose, question } = useAskBeforeClosing(changed, onClose);
  return (
    <>
      <DialogFrame title={title} subtitle={subtitle} onClose={requestClose} busy={isSending}
        footer={<DialogButtons form={form} saveLabel={saveLabel} saving={isSending} problem={failure} onCancel={requestClose} />}>
        <form id={form} noValidate className="space-y-4" onSubmit={(event) => { event.preventDefault(); onSubmit(); }}>{children}</form>
      </DialogFrame>
      {question}
    </>
  );
};
