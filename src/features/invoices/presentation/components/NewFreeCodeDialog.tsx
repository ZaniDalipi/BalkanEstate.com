import React, { useState } from 'react';
import type { FreeCodeAnswer } from '../../data/invoiceApi';
import { filledIn, FREE_CODE_CHECKS } from '../../domain/fields';
import { useInvoiceForm } from '../hooks/useInvoiceForm';
import { useInvoiceActions } from '../hooks/useInvoices';
import { useInvoiceTexts } from '../hooks/useInvoiceTexts';
import { Field } from './Field';
import { FormDialog } from './FormDialog';
import { PlanField } from './PlanField';
import { SendFields } from './SendFields';

/** A plan for nothing, for one person. */
export const NewFreeCodeDialog: React.FC<{ onClose: () => void; onDone: (answer: FreeCodeAnswer) => void }> = ({ onClose, onDone }) => {
  const { t } = useInvoiceTexts();
  const { createCode } = useInvoiceActions();
  const { values, problems, failure, isSending, edit, submit } = useInvoiceForm({ name: '', email: '', productId: '', validDays: '30', message: '' });
  const [send, setSend] = useState(true);
  const save = () => submit(FREE_CODE_CHECKS, async () => {
    const { validDays, message, ...rest } = filledIn(values);
    onDone(await createCode({ ...rest, validDays: Number(validDays), send, ...(send && message ? { message } : {}) }));
  });

  return (
    <FormDialog title={t('admin:invoices.newCode.title', 'New free code')} saveLabel={t('admin:invoices.newCode.save', 'Create code')} content={{ values, send }} isSending={isSending} failure={failure} onSubmit={() => void save()} onClose={onClose}>
      <p className="text-sm text-gray-700">{t('admin:invoices.newCode.intro', 'The person pays nothing, so there is no invoice and never a refund. The code works once.')}</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t('admin:invoices.form.personName', 'Name')} required value={values.name} onValue={(name) => edit({ name })} problem={problems.name} disabled={isSending} />
        <Field label={t('admin:invoices.form.email', 'Email')} required type="email" value={values.email} onValue={(email) => edit({ email })} problem={problems.email} disabled={isSending} />
      </div>
      <PlanField value={values.productId} problem={problems.productId} onPick={(productId) => edit({ productId })} />
      <Field label={t('admin:invoices.newCode.validDays', 'Days to use the code')} inputMode="numeric" value={values.validDays} onValue={(validDays) => edit({ validDays })} problem={problems.validDays} disabled={isSending}
        hint={t('admin:invoices.newCode.validDaysHint', '1 to 365 days. The plan itself runs its full time.')} />
      <SendFields label={t('admin:invoices.newCode.send', 'Email the code now')} send={send} onSend={setSend} message={values.message} onMessage={(message) => edit({ message })} problem={problems.message} disabled={isSending} />
    </FormDialog>
  );
};
