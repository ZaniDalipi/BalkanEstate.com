import React from 'react';
import { Button } from '@/src/shared/components/ui/Button';
import { isOverdue, type Invoice } from '../../domain/invoice';
import { useInvoiceTexts } from '../hooks/useInvoiceTexts';
import { CopyCode } from './CopyCode';
import { InvoiceProgress } from './InvoiceProgress';
import { StatusBadge } from './StatusBadge';

export type InvoiceAction = 'paid' | 'send' | 'cancel' | 'refund' | 'invoice' | 'credit-note';

/** One invoice: who, what, where it stands, and what can be done next. */
export const InvoiceCard: React.FC<{ invoice: Invoice; busy: boolean; onAction: (action: InvoiceAction) => void }> = ({ invoice, busy, onAction }) => {
  const { t, money, status } = useInvoiceTexts();
  const { number, customer, planName, amount, currency, code, plan } = invoice;
  const action = (name: InvoiceAction, label: string, variant: 'primary' | 'outline' = 'outline') =>
    <Button key={name} variant={variant} className="flex-1 sm:min-h-[44px] sm:flex-none" disabled={busy} onClick={() => onAction(name)}>{label}</Button>;
  const isOpen = invoice.status === 'open';
  const isPaid = invoice.status === 'paid';
  const wantsRefund = isPaid && !!plan?.refundRequestedAt;

  return (
    <li aria-label={number} className={`rounded-2xl border bg-white p-4 shadow-sm ${wantsRefund ? 'border-red-300' : 'border-gray-200'}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1 basis-56">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-sm font-semibold text-gray-900">{number}</span>
            <StatusBadge colour={invoice.status}>{status(invoice.status)}</StatusBadge>
            {isOverdue(invoice) && <span className="text-xs font-semibold text-red-700">{t('admin:invoices.card.overdue', 'Overdue')}</span>}
          </div>
          <p className="mt-1 break-words font-semibold text-gray-900">{customer.company ? `${customer.company} (${customer.name})` : customer.name}</p>
          <p className="break-words text-sm text-gray-600">{customer.email}</p>
        </div>
        <div className="text-left sm:text-right">
          <p className="text-lg font-bold text-gray-900">{money(amount, currency)}</p>
          <p className="text-sm text-gray-600">{planName}</p>
        </div>
      </div>
      <InvoiceProgress invoice={invoice} />
      {isPaid && code && !plan && <div className="mt-2"><CopyCode code={code} /></div>}
      <div className="mt-3 flex flex-wrap gap-2 border-t border-gray-100 pt-3">
        {isOpen && action('paid', t('admin:invoices.card.paid', 'Mark as paid'), 'primary')}
        {wantsRefund && action('refund', t('admin:invoices.card.answerRefund', 'Answer the refund'), 'primary')}
        {action('invoice', t('admin:invoices.card.pdf', 'Invoice PDF'))}
        {invoice.refund && action('credit-note', t('admin:invoices.card.creditPdf', 'Credit note PDF'))}
        {invoice.status !== 'cancelled' && action('send', isPaid && !plan ? t('admin:invoices.card.sendCode', 'Email invoice and code') : invoice.status === 'refunded' ? t('admin:invoices.card.sendCredit', 'Email credit note') : t('admin:invoices.card.send', 'Email invoice'))}
        {isPaid && !wantsRefund && action('refund', t('admin:invoices.card.refund', 'Refund'))}
        {isOpen && action('cancel', t('admin:invoices.card.cancel', 'Cancel invoice'))}
      </div>
    </li>
  );
};
