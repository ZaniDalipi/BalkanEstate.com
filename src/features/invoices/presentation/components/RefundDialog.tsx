import React, { useState } from 'react';
import type { InvoiceAnswer } from '../../data/invoiceApi';
import { readAmount, refundChecks } from '../../domain/fields';
import type { Invoice } from '../../domain/invoice';
import { useInvoiceForm } from '../hooks/useInvoiceForm';
import { useInvoiceActions } from '../hooks/useInvoices';
import { useInvoiceTexts } from '../hooks/useInvoiceTexts';
import { Field, TextField, Tick } from './Field';
import { FormDialog } from './FormDialog';
import { PolicyVerdict } from './PolicyVerdict';

/** Ends the plan and writes the credit note. The money itself is sent from the bank. */
export const RefundDialog: React.FC<{ invoice: Invoice; onClose: () => void; onDone: (answer: InvoiceAnswer) => void }> = ({ invoice, onClose, onDone }) => {
  const { t, money } = useInvoiceTexts();
  const { change } = useInvoiceActions();
  const { values, problems, failure, isSending, edit, submit } = useInvoiceForm({ amount: String(invoice.amount), reason: invoice.plan?.refundNote ?? '' });
  const [send, setSend] = useState(true);
  const [anyway, setAnyway] = useState(false);
  const isCovered = invoice.plan?.refundPossible !== false;
  const save = () => submit(refundChecks(invoice.amount), async () => {
    onDone(await change({ id: invoice.id, step: 'refund', body: { amount: readAmount(values.amount) ?? 0, reason: values.reason.trim(), send, ...(anyway ? { outsidePolicy: true } : {}) } }));
  });

  return (
    <FormDialog title={t('admin:invoices.refund.title', 'Refund')} subtitle={`${invoice.number} · ${invoice.customer.name}`} saveLabel={t('admin:invoices.refund.save', 'Refund and end the plan')}
      content={{ values, send, anyway }} isSending={isSending} failure={failure} onSubmit={() => void save()} onClose={onClose}>
      <PolicyVerdict invoice={invoice} />
      {!isCovered && <Tick label={t('admin:invoices.refund.anyway', 'Refund it anyway')} checked={anyway} onChange={setAnyway} disabled={isSending} />}
      <Field label={t('admin:invoices.refund.amount', 'Amount to send back (€)')} inputMode="decimal" value={values.amount} onValue={(amount) => edit({ amount })} problem={problems.amount} disabled={isSending}
        hint={t('admin:invoices.refund.amountHint', { amount: money(invoice.amount, invoice.currency), defaultValue: '{{amount}} was paid.' })} />
      <TextField label={t('admin:invoices.refund.reason', 'Reason (only you see it)')} value={values.reason} onValue={(reason) => edit({ reason })} problem={problems.reason} disabled={isSending} />
      <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">{t('admin:invoices.refund.byHand', 'This site does not move the money. Send it from your bank to the account the customer paid from.')}</p>
      <Tick label={t('admin:invoices.refund.send', 'Email the credit note now')} checked={send} onChange={setSend} disabled={isSending} />
    </FormDialog>
  );
};
