import React, { useState } from 'react';
import type { InvoiceAnswer } from '../../data/invoiceApi';
import { readAmount, refundChecks, today, yearAgo } from '../../domain/fields';
import { isRefundCovered, type Invoice } from '../../domain/invoice';
import { useInvoiceForm } from '../hooks/useInvoiceForm';
import { useInvoiceActions } from '../hooks/useInvoices';
import { useInvoiceTexts } from '../hooks/useInvoiceTexts';
import { DayField, Field, TextField, Tick } from './Field';
import { FormDialog } from './FormDialog';
import { PolicyVerdict } from './PolicyVerdict';

/** Ends the plan and writes the credit note. The money itself is sent from the bank. */
export const RefundDialog: React.FC<{ invoice: Invoice; onClose: () => void; onDone: (answer: InvoiceAnswer) => void }> = ({ invoice, onClose, onDone }) => {
  const { t, money } = useInvoiceTexts();
  const { change } = useInvoiceActions();
  const { values, problems, failure, isSending, edit, submit } = useInvoiceForm({ askedOn: today(), amount: String(invoice.amount), reason: invoice.plan?.refundNote ?? '' });
  const [anyway, setAnyway] = useState(false);
  const isCovered = isRefundCovered(invoice, values.askedOn);
  // Who asked on the site has a date already, and an unused code has no time limit
  const needsDay = !!invoice.plan && !invoice.plan.refundRequestedAt;
  const save = () => submit(refundChecks(invoice.amount), async () => {
    onDone(await change({ id: invoice.id, step: 'refund', body: { ...(needsDay ? { askedOn: values.askedOn } : {}), amount: readAmount(values.amount) ?? 0, reason: values.reason.trim(), ...(anyway && !isCovered ? { outsidePolicy: true } : {}) } }));
  });

  return (
    <FormDialog title={t('admin:invoices.refund.title', 'Refund')} subtitle={`${invoice.number} · ${invoice.customer.name}`} saveLabel={t('admin:invoices.refund.save', 'Refund and end the plan')}
      content={{ values, anyway }} isSending={isSending} failure={failure} onSubmit={() => void save()} onClose={onClose}>
      {needsDay && <DayField label={t('admin:invoices.refund.askedOn', 'Asked for it on')} max={today()} min={yearAgo()} value={values.askedOn} onValue={(askedOn) => edit({ askedOn })} problem={problems.askedOn} disabled={isSending}
        hint={t('admin:invoices.refund.askedOnHint', 'The day their email arrived. The refund policy counts this day.')} />}
      <PolicyVerdict invoice={invoice} isCovered={isCovered} />
      {!isCovered && <Tick label={t('admin:invoices.refund.anyway', 'Refund it anyway')} checked={anyway} onChange={setAnyway} disabled={isSending} />}
      <Field label={t('admin:invoices.refund.amount', 'Amount to send back (€)')} inputMode="decimal" value={values.amount} onValue={(amount) => edit({ amount })} problem={problems.amount} disabled={isSending}
        hint={t('admin:invoices.refund.amountHint', { amount: money(invoice.amount, invoice.currency), defaultValue: '{{amount}} was paid.' })} />
      <TextField label={t('admin:invoices.refund.reason', 'Reason (only you see it)')} value={values.reason} onValue={(reason) => edit({ reason })} problem={problems.reason} disabled={isSending} />
      <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">{t('admin:invoices.refund.byHand', 'This site does not move the money. Send it from your bank to the account the customer paid from.')}</p>
    </FormDialog>
  );
};
