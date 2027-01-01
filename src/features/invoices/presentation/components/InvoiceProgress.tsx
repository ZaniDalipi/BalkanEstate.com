import React from 'react';
import type { Invoice } from '../../domain/invoice';
import { useInvoiceTexts } from '../hooks/useInvoiceTexts';

/** What has happened to an invoice so far, in a few short lines. */
export const InvoiceProgress: React.FC<{ invoice: Invoice }> = ({ invoice: { issuedAt, dueAt, paidOn, sentAt, plan, refund, status, currency, code } }) => {
  const { t, day, money } = useInvoiceTexts();
  const facts = [
    t('admin:invoices.card.issued', { date: day(issuedAt), defaultValue: 'Written {{date}}' }),
    status === 'open' && t('admin:invoices.card.due', { date: day(dueAt), defaultValue: 'Pay by {{date}}' }),
    paidOn && t('admin:invoices.card.paidOn', { date: day(paidOn), defaultValue: 'Paid {{date}}' }),
    sentAt ? t('admin:invoices.card.sent', { date: day(sentAt), defaultValue: 'Last emailed {{date}}' }) : t('admin:invoices.card.notSent', 'Not emailed yet'),
    plan && t('admin:invoices.card.started', { date: day(plan.startedAt), who: plan.by ?? '', defaultValue: 'Plan started {{date}} by {{who}}' }),
    status === 'paid' && code && !plan && t('admin:invoices.card.codeWaits', 'Code not used yet'),
    refund && t('admin:invoices.card.refunded', { date: day(refund.at), amount: money(refund.amount, currency), defaultValue: 'Refunded {{amount}} on {{date}}' }),
  ].filter(Boolean);
  return (
    <>
      <p className="mt-2 break-words text-sm text-gray-600">{facts.join(' · ')}</p>
      {status === 'paid' && plan?.refundRequestedAt && (
        <p className="mt-2 break-words rounded-xl bg-red-50 p-3 text-sm text-red-900">
          <strong>{t('admin:invoices.card.wantsRefund', { date: day(plan.refundRequestedAt), defaultValue: 'Asked for a refund on {{date}}' })}</strong>{plan.refundNote && `: ${plan.refundNote}`}
        </p>
      )}
    </>
  );
};
