import React, { useState } from 'react';
import { Button } from '@/src/shared/components/ui/Button';
import type { FreeCodeAnswer } from '../../data/invoiceApi';
import type { FreeCode, MailReport } from '../../domain/invoice';
import { useFreeCodes, useInvoiceActions } from '../hooks/useInvoices';
import { useInvoiceTexts } from '../hooks/useInvoiceTexts';
import { FreeCodeCard } from './FreeCodeCard';
import { ListState } from './ListState';
import { MailNotice } from './MailNotice';
import { NewFreeCodeDialog } from './NewFreeCodeDialog';

/** Codes that give somebody a plan for nothing. */
export const FreeCodesPanel: React.FC = () => {
  const { t, refusal } = useInvoiceTexts();
  const [page, setPage] = useState(1);
  const list = useFreeCodes(page);
  const { sendCode } = useInvoiceActions();
  const [isNew, setIsNew] = useState(false);
  const [report, setReport] = useState<MailReport | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const done = ({ code, mailed }: FreeCodeAnswer): void => { setIsNew(false); setFailure(null); setReport({ mailed, to: code.to?.email ?? '', code: code.code }); };
  const send = async ({ id }: FreeCode): Promise<void> => {
    setBusyId(id); setFailure(null); setReport(null);
    try { done(await sendCode(id)); } catch (error) { setFailure(refusal(error)); } finally { setBusyId(null); }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="flex-1 basis-56 text-sm text-gray-600">{t('admin:invoices.newCode.intro', 'The person pays nothing, so there is no invoice and never a refund. The code works once.')}</p>
        <Button onClick={() => setIsNew(true)}>{t('admin:invoices.newCode.title', 'New free code')}</Button>
      </div>
      {report && <MailNotice report={report} onClose={() => setReport(null)} />}
      {failure && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{failure}</p>}
      <ListState data={list.data} isFetching={list.isFetching} hasFailed={list.isError} onRetry={() => void list.refetch()} onPage={setPage} empty={t('admin:invoices.noCodes', 'No free codes yet.')}>
        {(code) => <FreeCodeCard key={code.id} code={code} busy={busyId === code.id} onSend={() => void send(code)} />}
      </ListState>
      {isNew && <NewFreeCodeDialog onClose={() => setIsNew(false)} onDone={(answer) => { setPage(1); done(answer); }} />}
    </div>
  );
};
