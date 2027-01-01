import React, { useState } from 'react';
import { Button } from '@/src/shared/components/ui/Button';
import { filledIn, readAmount, SELLER_CHECKS } from '../../domain/fields';
import type { Seller } from '../../domain/invoice';
import { useInvoiceForm } from '../hooks/useInvoiceForm';
import { useInvoiceActions } from '../hooks/useInvoices';
import { useInvoiceTexts } from '../hooks/useInvoiceTexts';
import { Field, TextField } from './Field';

type Key = keyof typeof SELLER_CHECKS;
const startOf = (seller: Seller | null): Record<Key, string> =>
  Object.fromEntries((Object.keys(SELLER_CHECKS) as Key[]).map((key) => [key, String(seller?.[key] ?? '')])) as Record<Key, string>;

/** Your company and bank account, as printed on new invoices. */
export const SellerForm: React.FC<{ seller: Seller | null }> = ({ seller }) => {
  const { t } = useInvoiceTexts();
  const { saveSeller } = useInvoiceActions();
  const { values, problems, failure, isSending, edit, submit } = useInvoiceForm<Key>(startOf(seller));
  const [isSaved, setIsSaved] = useState(false);
  const line = (key: Key, label: string, more: Partial<React.ComponentProps<typeof Field>> = {}) =>
    <Field label={label} value={values[key]} onValue={(value) => { edit({ [key]: value }); setIsSaved(false); }} problem={problems[key]} disabled={isSending} {...more} />;
  const save = () => submit(SELLER_CHECKS, async () => {
    await saveSeller({ ...filledIn(values), vatRate: readAmount(values.vatRate) ?? 0 });
    setIsSaved(true);
  });

  return (
    <form noValidate onSubmit={(event) => { event.preventDefault(); void save(); }} className="space-y-6 rounded-2xl border border-gray-200 bg-white p-4 animate-fade-in motion-reduce:animate-none sm:p-6">
      <p className="text-sm text-gray-600">{t('admin:invoices.seller.intro', 'Printed on every new invoice. Invoices you already wrote stay as they are. Ask your accountant what your invoices must show.')}</p>
      <fieldset>
        <legend className="mb-3 font-semibold text-gray-900">{t('admin:invoices.seller.company', 'Your company')}</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          {line('companyName', t('admin:invoices.seller.name', 'Company name'), { required: true })}
          {line('email', t('admin:invoices.form.email', 'Email'), { required: true, type: 'email' })}
          {line('address', t('admin:invoices.seller.address', 'Address'), { required: true })}
          {line('country', t('admin:invoices.seller.country', 'Country'), { required: true })}
          {line('registrationNumber', t('admin:invoices.seller.registration', 'Registration number (optional)'))}
          {line('taxNumber', t('admin:invoices.form.taxNumber', 'Tax number (optional)'))}
          {line('phone', t('admin:invoices.seller.phone', 'Phone (optional)'), { type: 'tel' })}
          {line('vatRate', t('admin:invoices.seller.vat', 'VAT in % (0 when you charge none)'), { required: true, inputMode: 'decimal', hint: t('admin:invoices.seller.vatHint', 'Your plan prices already include it.') })}
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-3 font-semibold text-gray-900">{t('admin:invoices.seller.bank', 'Where the money goes')}</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          {line('accountHolder', t('admin:invoices.seller.holder', 'Account holder'), { required: true })}
          {line('bankName', t('admin:invoices.seller.bankName', 'Bank'), { required: true })}
          {line('iban', 'IBAN', { required: true, autoComplete: 'off' })}
          {line('swift', t('admin:invoices.seller.swift', 'SWIFT / BIC (optional)'), { autoComplete: 'off' })}
        </div>
      </fieldset>
      <TextField label={t('admin:invoices.seller.footer', 'Text at the bottom (optional)')} value={values.footer} onValue={(footer) => { edit({ footer }); setIsSaved(false); }} problem={problems.footer} disabled={isSending}
        hint={t('admin:invoices.seller.footerHint', 'For example why you charge no VAT.')} />
      {failure && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{failure}</p>}
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" isLoading={isSending}>{t('admin:invoices.seller.save', 'Save details')}</Button>
        {isSaved && <p role="status" className="text-sm font-medium text-emerald-700">{t('admin:invoices.seller.saved', 'Saved')}</p>}
      </div>
    </form>
  );
};
