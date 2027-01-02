import React, { useState } from 'react';
import type { InvoiceAnswer } from '../../data/invoiceApi';
import { filledIn, INVOICE_CHECKS, readAmount, today, yearAgo } from '../../domain/fields';
import { useInvoiceForm } from '../hooks/useInvoiceForm';
import { useInvoiceActions } from '../hooks/useInvoices';
import { useInvoiceTexts } from '../hooks/useInvoiceTexts';
import { DayField, Field, TextField, Tick } from './Field';
import { FormDialog } from './FormDialog';
import { PlanField } from './PlanField';

const START = { name: '', email: '', company: '', address: '', country: '', taxNumber: '', productId: '', amount: '', dueDays: '14', paidOn: '', paymentReference: '', note: '' };

/** A new invoice, for a customer who will pay or has already paid by bank transfer. */
export const NewInvoiceDialog: React.FC<{ onClose: () => void; onDone: (answer: InvoiceAnswer) => void }> = ({ onClose, onDone }) => {
  const { t } = useInvoiceTexts();
  const { create } = useInvoiceActions();
  const { values, problems, failure, isSending, edit, submit } = useInvoiceForm(START);
  const [isPaid, setIsPaid] = useState(false);
  const line = (key: keyof typeof START, label: string, more: Partial<React.ComponentProps<typeof Field>> = {}) =>
    <Field label={label} value={values[key]} onValue={(value) => edit({ [key]: value })} problem={problems[key]} disabled={isSending} {...more} />;

  const { dueDays, paidOn, ...always } = INVOICE_CHECKS;
  const save = () => submit({ ...always, ...(isPaid ? { paidOn } : { dueDays }) }, async () => {
    const { amount, dueDays: days, paidOn: day, paymentReference, ...rest } = filledIn(values);
    onDone(await create({
      ...rest, amount: readAmount(amount) ?? 0,
      ...(isPaid ? { paidOn: day, ...(paymentReference ? { paymentReference } : {}) } : { dueDays: Number(days) }),
    }));
  });

  return (
    <FormDialog title={t('admin:invoices.new.title', 'New invoice')} saveLabel={t('admin:invoices.new.save', 'Create invoice')} content={{ values, isPaid }} isSending={isSending} failure={failure} onSubmit={() => void save()} onClose={onClose}>
      <div className="grid gap-4 sm:grid-cols-2">
        {line('name', t('admin:invoices.form.name', 'Customer name'), { required: true })}
        {line('email', t('admin:invoices.form.email', 'Email'), { required: true, type: 'email' })}
        {line('company', t('admin:invoices.form.company', 'Company (optional)'))}
        {line('taxNumber', t('admin:invoices.form.taxNumber', 'Tax number (optional)'))}
        {line('address', t('admin:invoices.form.address', 'Address (optional)'))}
        {line('country', t('admin:invoices.form.country', 'Country (optional)'))}
      </div>
      <PlanField value={values.productId} problem={problems.productId} onPick={(productId, price) => edit({ productId, ...(price ? { amount: String(price) } : {}) })} />
      {line('amount', t('admin:invoices.form.amount', 'Amount to pay (€)'), { required: true, inputMode: 'decimal', hint: t('admin:invoices.form.amountHint', 'The price of the plan. Change it if you agreed something else.') })}
      <Tick label={t('admin:invoices.form.alreadyPaid', 'The money has already arrived')} checked={isPaid} disabled={isSending} onChange={(paid) => { setIsPaid(paid); if (paid && !values.paidOn) edit({ paidOn: today() }); }} />
      {isPaid ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <DayField label={t('admin:invoices.form.paidOn', 'Arrived on')} max={today()} min={yearAgo()} value={values.paidOn} onValue={(paidOn) => edit({ paidOn })} problem={problems.paidOn} disabled={isSending} />
          {line('paymentReference', t('admin:invoices.form.reference', 'Bank reference (optional)'))}
        </div>
      ) : line('dueDays', t('admin:invoices.form.dueDays', 'Days to pay'), { inputMode: 'numeric', hint: t('admin:invoices.form.dueDaysHint', '1 to 90 days') })}
      <TextField label={t('admin:invoices.form.note', 'Note on the invoice (optional)')} value={values.note} onValue={(note) => edit({ note })} problem={problems.note} disabled={isSending} />
    </FormDialog>
  );
};
