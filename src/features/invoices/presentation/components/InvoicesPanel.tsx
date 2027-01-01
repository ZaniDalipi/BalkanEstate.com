import React, { useState } from 'react';
import { useDebouncedValue } from '@/src/features/developments/hooks/useDebouncedValue';
import { Button } from '@/src/shared/components/ui/Button';
import ConfirmationModal from '@/src/shared/components/ui/ConfirmationModal';
import type { InvoiceStatus } from '../../domain/invoice';
import { useInvoiceSteps } from '../hooks/useInvoiceSteps';
import { useInvoices, useSeller } from '../hooks/useInvoices';
import { useInvoiceTexts } from '../hooks/useInvoiceTexts';
import { InvoiceCard } from './InvoiceCard';
import { InvoiceFilters } from './InvoiceFilters';
import { ListState } from './ListState';
import { LoadFailed } from './LoadFailed';
import { MailNotice } from './MailNotice';
import { NewInvoiceDialog } from './NewInvoiceDialog';
import { PaidDialog } from './PaidDialog';
import { RefundDialog } from './RefundDialog';

/** Every invoice, newest first. Without company details none can be written, so it leads there first. */
export const InvoicesPanel: React.FC<{ onSeller: () => void }> = ({ onSeller }) => {
  const { t } = useInvoiceTexts();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<InvoiceStatus>();
  const [page, setPage] = useState(1);
  const list = useInvoices({ search: useDebouncedValue(search.trim(), 300), status, page });
  const seller = useSeller();
  const { dialog, setDialog, report, clearReport, failure, busyId, act, cancel, done } = useInvoiceSteps();
  const close = () => setDialog(null);
  const sellerFailed = !!seller.error && seller.data === undefined;
  const listFailed = !!list.error && !list.data;
  /** Without the company details nobody can write an invoice, so trying again loads both. */
  const retry = () => { void list.refetch(); if (sellerFailed) void seller.refetch(); };

  return (
    <div className="space-y-4">
      {seller.data === null ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          <p className="flex-1 basis-56">{t('admin:invoices.needSeller', 'Before the first invoice, enter your company and bank details. They are printed on every invoice.')}</p>
          <Button onClick={onSeller}>{t('admin:invoices.fillIn', 'Enter details')}</Button>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="flex-1 basis-56 text-sm text-gray-600">{t('admin:invoices.intro', 'Create an invoice, download the PDF and send it yourself. When the money is in your bank, mark it as paid and send the customer the code that starts the plan.')}</p>
          <Button disabled={!seller.data} onClick={() => setDialog({ kind: 'new' })}>{t('admin:invoices.new.title', 'New invoice')}</Button>
        </div>
      )}
      {sellerFailed && !listFailed && <LoadFailed error={seller.error} onRetry={retry} isRetrying={seller.isFetching} />}
      {report && <MailNotice report={report} onClose={clearReport} onPdf={report.pdf && (() => act(report.pdf!.invoice, report.pdf!.document))} />}
      {failure && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{failure}</p>}
      <InvoiceFilters search={search} onSearch={(text) => { setSearch(text); setPage(1); }} status={status} onStatus={(next) => { setStatus(next); setPage(1); }} />
      <ListState data={list.data} isFetching={list.isFetching} error={list.error} onRetry={retry} onPage={setPage}
        empty={search || status ? t('admin:invoices.noMatch', 'No invoice matches.') : t('admin:invoices.empty', 'No invoices yet.')}>
        {(invoice) => <InvoiceCard key={invoice.id} invoice={invoice} busy={busyId === invoice.id} onAction={(action) => act(invoice, action)} />}
      </ListState>
      {dialog?.kind === 'new' && <NewInvoiceDialog onClose={close} onDone={(answer) => { setPage(1); done(answer); }} />}
      {dialog?.kind === 'paid' && <PaidDialog invoice={dialog.invoice} onClose={close} onDone={done} />}
      {dialog?.kind === 'refund' && <RefundDialog invoice={dialog.invoice} onClose={close} onDone={done} />}
      {dialog?.kind === 'cancel' && (
        <ConfirmationModal isOpen onClose={close} onConfirm={() => cancel(dialog.invoice)} title={t('admin:invoices.cancel.title', 'Cancel this invoice?')}
          message={t('admin:invoices.cancel.text', { number: dialog.invoice.number, defaultValue: '{{number}} keeps its number, but nobody can pay it any more.' })}
          confirmLabel={t('admin:invoices.card.cancel', 'Cancel invoice')} cancelLabel={t('admin:invoices.cancel.keep', 'Keep it')} cancelPrimary />
      )}
    </div>
  );
};
