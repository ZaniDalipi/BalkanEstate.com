import React from 'react';
import type { Problem } from '../../domain/fields';
import { useInvoiceTexts } from '../hooks/useInvoiceTexts';
import { TextField, Tick } from './Field';

interface Props { label: string; send: boolean; onSend: (send: boolean) => void; message: string; onMessage: (message: string) => void; problem?: Problem; disabled?: boolean }

/** Whether it goes out by email now, and a few own words above the text. */
export const SendFields: React.FC<Props> = ({ label, send, onSend, message, onMessage, problem, disabled }) => {
  const { t } = useInvoiceTexts();
  return (
    <div className="space-y-2 rounded-xl bg-gray-50 p-3">
      <Tick label={label} checked={send} onChange={onSend} disabled={disabled} />
      {send && <TextField label={t('admin:invoices.form.message', 'Your own words in the email (optional)')} value={message} onValue={onMessage} problem={problem} disabled={disabled}
        hint={t('admin:invoices.form.messageHint', 'The rest of the email and the PDF are in English.')} />}
    </div>
  );
};
