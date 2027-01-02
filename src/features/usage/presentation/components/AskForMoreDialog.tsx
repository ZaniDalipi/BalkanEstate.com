import React, { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import DialogFrame from '@/src/shared/components/ui/DialogFrame';
import DialogButtons from '@/src/shared/components/ui/DialogButtons';
import { Button } from '@/src/shared/components/ui/Button';
import { Input } from '@/src/shared/components/ui/Input';
import { useAskBeforeClosing } from '@/src/shared/hooks/useAskBeforeClosing';
import { readWanted, type LimitName } from '../../domain/usage';
import { useLimitName } from '../hooks/useLimitName';
import { useAskForMore } from '../hooks/useMyUsage';

const MAX_LENGTH = 1000;

/** Asks the team for more of one limit: how many, and why, if somebody wants to say so. */
const AskForMoreDialog: React.FC<{ name: LimitName; onClose: () => void }> = ({ name, onClose }) => {
  const { t } = useTranslation(['usage', 'common']);
  const nameOf = useLimitName();
  const field = useId();
  const [wanted, setWanted] = useState('');
  const [message, setMessage] = useState('');
  const [isWrong, setIsWrong] = useState(false);
  const { mutate, isPending, isError, isSuccess } = useAskForMore();
  const { requestClose, question } = useAskBeforeClosing((wanted + message).trim() !== '' && !isSuccess, onClose);

  const send = () => {
    const amount = readWanted(wanted);
    if (amount.ok === false) { setIsWrong(true); return; }
    mutate({ name, ...(amount.value ? { wanted: amount.value } : {}), ...(message.trim() ? { message: message.trim() } : {}) });
  };

  const footer = isSuccess
    ? <Button fullWidth onClick={requestClose}>{t('common:close', 'Close')}</Button>
    : <DialogButtons onCancel={requestClose} onSave={send} saving={isPending} saveLabel={t('usage:ask.send', 'Send request')} savingLabel={t('usage:ask.sending', 'Sending…')}
        problem={isError ? `${t('usage:ask.failedTitle', 'The request was not sent')}. ${t('usage:ask.failedText', 'Check your connection and try again.')}` : undefined} />;

  return (
    <DialogFrame compact title={t('usage:requestMore', 'Request more')} subtitle={nameOf(name)} onClose={requestClose} busy={isPending} footer={footer}>
      {isSuccess ? (
        <p role="status" className="text-sm text-neutral-700">{t('usage:ask.sentText', 'Our team will look at it and write to you.')}</p>
      ) : (
        <div className="space-y-4">
          <p className="text-sm text-neutral-600">{t('usage:ask.intro', 'Our team can add more to your account. Tell us what you need.')}</p>
          <Input label={t('usage:ask.wanted', 'How many more? (optional)')} inputMode="numeric" value={wanted} maxLength={6} disabled={isPending}
            onChange={(event) => { setWanted(event.target.value); setIsWrong(false); }}
            error={isWrong ? t('usage:ask.wantedProblem', 'Enter a whole number from 1 to 10000, or leave it empty.') : undefined} />
          <div>
            <label htmlFor={field} className="mb-1.5 block text-sm font-medium text-gray-700">{t('usage:ask.message', 'Your message (optional)')}</label>
            <textarea id={field} rows={3} maxLength={MAX_LENGTH} value={message} disabled={isPending} onChange={(event) => setMessage(event.target.value)}
              className="w-full resize-none rounded-lg border border-neutral-300 px-3 py-2 text-base focus:outline-none focus:ring-2 focus:ring-primary sm:text-sm" />
          </div>
        </div>
      )}
      {question}
    </DialogFrame>
  );
};

export default AskForMoreDialog;
