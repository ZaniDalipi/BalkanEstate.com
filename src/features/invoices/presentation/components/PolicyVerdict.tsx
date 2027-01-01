import React from 'react';
import type { Invoice } from '../../domain/invoice';
import { useInvoiceTexts } from '../hooks/useInvoiceTexts';

/** What the refund policy says about a paid invoice. */
export const PolicyVerdict: React.FC<{ invoice: Invoice }> = ({ invoice: { plan } }) => {
  const { t, day, noRefund } = useInvoiceTexts();
  const isCovered = plan?.refundPossible !== false;
  const text = !plan ? t('admin:invoices.verdict.unused', 'The code was not used yet. It stops working, and the whole amount can go back.')
    : plan.noRefund ? noRefund(plan.noRefund)
      : t('admin:invoices.verdict.covered', { date: plan.refundUntil ? day(plan.refundUntil) : '', defaultValue: 'The refund policy covers this payment until {{date}}.' });
  return <p className={`rounded-xl border p-3 text-sm ${isCovered ? 'border-emerald-200 bg-emerald-50 text-emerald-900' : 'border-red-200 bg-red-50 text-red-900'}`}>{text}</p>;
};
