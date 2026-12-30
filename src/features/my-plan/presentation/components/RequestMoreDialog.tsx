import React, { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useMutation } from '@tanstack/react-query';
import DialogFrame from '@/src/shared/components/ui/DialogFrame';
import DialogButtons from '@/src/shared/components/ui/DialogButtons';
import { Button } from '@/src/shared/components/ui/Button';
import { requestMoreListings } from '../../data/myPlanApi';
import { useAskBeforeClosing } from '@/src/shared/hooks/useAskBeforeClosing';

const MAX_LENGTH = 1000;

/** Asks the team for more listings this year, with a message if somebody wants to write one. */
const RequestMoreDialog: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { t } = useTranslation(['myPlan', 'common']);
  const [message, setMessage] = useState('');
  const field = useId();
  const { mutate, isPending, isError, isSuccess } = useMutation({ mutationFn: () => requestMoreListings(message.trim()) });
  const { requestClose, question } = useAskBeforeClosing(message.trim() !== '' && !isSuccess, onClose);

  const footer = isSuccess
    ? <Button fullWidth onClick={requestClose}>{t('common:close', 'Close')}</Button>
    : <DialogButtons onCancel={requestClose} onSave={() => mutate()} saving={isPending} saveLabel={t('myPlan:request.send', 'Send request')} savingLabel={t('myPlan:request.sending', 'Sending…')}
        problem={isError ? `${t('myPlan:request.failedTitle', 'The request was not sent')}. ${t('myPlan:request.failedText', 'Check your connection and try again.')}` : undefined} />;

  return (
    <DialogFrame compact title={t('myPlan:actions.request_more', 'Ask for more listings')} onClose={requestClose} busy={isPending} footer={footer}>
      {isSuccess ? (
        <p role="status" className="text-sm text-neutral-700">{t('myPlan:request.sentText', 'Our team will look at it and write to you.')}</p>
      ) : (
        <div className="space-y-3">
          <p className="text-sm text-neutral-600">{t('myPlan:request.intro', 'Our team can add more listings for this year. Tell us how many you need.')}</p>
          <label htmlFor={field} className="block text-sm font-medium text-neutral-800">{t('myPlan:request.message', 'Your message (optional)')}</label>
          <textarea id={field} rows={4} maxLength={MAX_LENGTH} value={message} onChange={(event) => setMessage(event.target.value)}
            className="w-full resize-none rounded-lg border border-neutral-300 px-3 py-2 text-base focus:outline-none focus:ring-2 focus:ring-primary sm:text-sm" />
        </div>
      )}
      {question}
    </DialogFrame>
  );
};

export default RequestMoreDialog;
