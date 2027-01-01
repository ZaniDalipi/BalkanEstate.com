import React from 'react';
import type { Mailed, MailReport } from '../../domain/invoice';
import { useInvoiceTexts } from '../hooks/useInvoiceTexts';
import { CopyCode } from './CopyCode';

const TEXTS: Record<Mailed, string> = {
  sent: 'Saved and emailed to {{to}}.',
  not_asked: 'Saved. Nothing was emailed.',
  failed: 'Saved, but the email to {{to}} did not go out. Try again, or send it yourself.',
  not_set_up: 'Saved, but this site cannot send emails yet. Download the PDF or copy the code and send it yourself.',
};

/** What happened to the email after a change. */
export const MailNotice: React.FC<{ report: MailReport; onClose: () => void }> = ({ report: { mailed, to, code }, onClose }) => {
  const { t } = useInvoiceTexts();
  const isFine = mailed === 'sent' || mailed === 'not_asked';
  return (
    <div role={isFine ? 'status' : 'alert'} className={`flex flex-wrap items-center gap-3 rounded-xl border p-3 text-sm animate-fade-in motion-reduce:animate-none ${isFine ? 'border-emerald-200 bg-emerald-50 text-emerald-900' : 'border-amber-300 bg-amber-50 text-amber-900'}`}>
      <p className="min-w-0 flex-1 basis-56 break-words">{t(`admin:invoices.mail.${mailed}`, { to, defaultValue: TEXTS[mailed] })}</p>
      {code && <CopyCode code={code} />}
      <button type="button" onClick={onClose} className="min-h-[44px] rounded-lg px-3 font-semibold hover:bg-black/5">{t('admin:invoices.ok', 'OK')}</button>
    </div>
  );
};
