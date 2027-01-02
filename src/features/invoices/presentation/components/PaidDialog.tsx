import React from 'react';
import type { InvoiceAnswer } from '../../data/invoiceApi';
import { filledIn, PAID_CHECKS, today, yearAgo } from '../../domain/fields';
import type { Invoice } from '../../domain/invoice';
import { useInvoiceForm } from '../hooks/useInvoiceForm';
import { useInvoiceActions } from '../hooks/useInvoices';
import { useInvoiceTexts } from '../hooks/useInvoiceTexts';
import { DayField, Field } from './Field';
import { FormDialog } from './FormDialog';

/** The money has arrived: makes the code that starts the plan. */
export const PaidDialog: React.FC<{ invoice: Invoice; onClose: () => void; onDone: (answer: InvoiceAnswer) => void }> = ({ invoice, onClose, onDone }) => {
  const { t, money } = useInvoiceTexts();
  const { change } = useInvoiceActions();
  const { values, problems, failure, isSending, edit, submit } = useInvoiceForm({ paidOn: today(), paymentReference: '' });
  const save = () => submit(PAID_CHECKS, async () => {
    onDone(await change({ id: invoice.id, step: 'paid', body: filledIn(values) }));
  });

  return (
    <FormDialog title={t('admin:invoices.paid.title', 'The money has arrived')} subtitle={`${invoice.number} · ${invoice.customer.name}`} saveLabel={t('admin:invoices.paid.save', 'Mark as paid')}
      content={values} isSending={isSending} failure={failure} onSubmit={() => void save()} onClose={onClose}>
      <p className="text-sm text-gray-700">{t('admin:invoices.paid.intro', { amount: money(invoice.amount, invoice.currency), plan: invoice.planName, defaultValue: 'Check your bank first: {{amount}} for {{plan}}. We then make a code that starts the plan. It works once.' })}</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <DayField label={t('admin:invoices.form.paidOn', 'Arrived on')} max={today()} min={yearAgo()} value={values.paidOn} onValue={(paidOn) => edit({ paidOn })} problem={problems.paidOn} disabled={isSending} />
        <Field label={t('admin:invoices.form.reference', 'Bank reference (optional)')} value={values.paymentReference} onValue={(paymentReference) => edit({ paymentReference })} problem={problems.paymentReference} disabled={isSending} />
      </div>
    </FormDialog>
  );
};
