import { useState } from 'react';
import { saveImage } from '@/src/shared/utils/pwa';
import { getInvoicePdf, type InvoiceAnswer, type InvoiceDocument } from '../../data/invoiceApi';
import type { Invoice, MailReport } from '../../domain/invoice';
import type { InvoiceAction } from '../components/InvoiceCard';
import { useInvoiceActions } from './useInvoices';
import { useInvoiceTexts } from './useInvoiceTexts';

export type OpenDialog = { kind: 'new' } | { kind: 'paid' | 'refund' | 'cancel'; invoice: Invoice } | null;

const reportOf = ({ invoice, mailed }: InvoiceAnswer): MailReport =>
  ({
  mailed, to: invoice.customer.email, code: invoice.status === 'paid' && !invoice.plan ? invoice.code : undefined,
  pdf: { invoice, document: invoice.status === 'refunded' ? 'credit-note' : 'invoice' },
});

/** What the buttons of an invoice do: open a window, or work at once and say how it went. */
export function useInvoiceSteps() {
  const { change } = useInvoiceActions();
  const { refusal } = useInvoiceTexts();
  const [dialog, setDialog] = useState<OpenDialog>(null);
  const [report, setReport] = useState<MailReport | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const work = async (id: string, run: () => Promise<void>): Promise<void> => {
    setBusyId(id); setFailure(null);
    try { await run(); } catch (error) { setFailure(refusal(error)); } finally { setBusyId(null); }
  };
  const done = (answer: InvoiceAnswer): void => { setDialog(null); setFailure(null); setReport(reportOf(answer)); };
  const download = async ({ id, number }: Invoice, document: InvoiceDocument): Promise<void> => saveImage(await getInvoicePdf(id, document), `${document}-${number}.pdf`);

  const act = (invoice: Invoice, action: InvoiceAction): void => {
    if (action === 'paid' || action === 'refund' || action === 'cancel') { setDialog({ kind: action, invoice }); return; }
    if (action === 'send') setReport(null);
    void work(invoice.id, async () => (action === 'send' ? done(await change({ id: invoice.id, step: 'send' })) : download(invoice, action)));
  };
  const cancel = (invoice: Invoice): void => { setDialog(null); setReport(null); void work(invoice.id, async () => { await change({ id: invoice.id, step: 'cancel' }); }); };
  return { dialog, setDialog, report, clearReport: () => setReport(null), failure, busyId, act, cancel, done };
}
