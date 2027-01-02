import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';

const SALES = 'sales@balkanestateai.com';

interface PayByInvoiceProps {
  planName: string;
  /** A plan starts with a code in My Account; a promotion takes its code in the payment window. */
  isPlan: boolean;
}

/** How to pay while the site takes no online payments: an invoice, a bank transfer, then a code. */
export const PayByInvoice: React.FC<PayByInvoiceProps> = ({ planName, isPlan }) => {
  const { t } = useTranslation(['payment']);
  const subject = t('payment:byInvoice.mailSubject', { plan: planName, defaultValue: 'Invoice for {{plan}}' });
  const body = t('payment:byInvoice.mailBody', { plan: planName, defaultValue: 'Hello, please send me an invoice for {{plan}}.' });
  const steps = [
    t('payment:byInvoice.ask', 'Write to us. We send you an invoice.'),
    t('payment:byInvoice.pay', 'Pay it by bank transfer.'),
    isPlan
      ? t('payment:byInvoice.code', 'When the money has arrived, we send you a code. Enter it in My Account → Subscription to start your plan.')
      : t('payment:byInvoice.codeHere', 'When the money has arrived, we send you a code. Enter it here, at the top.'),
  ];
  return (
    <section aria-labelledby="pay-by-invoice" className="rounded-xl border border-neutral-200 bg-white p-4">
      <div className="flex items-center gap-3">
        <SoftIcon name="landmark" className="h-10 w-10 flex-shrink-0" />
        <div className="min-w-0">
          <h3 id="pay-by-invoice" className="font-semibold text-neutral-800">{t('payment:byInvoice.title', 'Pay by invoice')}</h3>
          <p className="text-sm text-neutral-600">{t('payment:byInvoice.cardNotYet', 'Online payment is not available yet.')}</p>
        </div>
      </div>
      <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm text-neutral-700">
        {steps.map((step) => <li key={step}>{step}</li>)}
      </ol>
      <a href={`mailto:${SALES}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`}
        className="mt-4 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 font-semibold text-white transition-colors hover:bg-primary-dark">
        <SoftIcon name="envelope" className="h-5 w-5" />
        {t('payment:byInvoice.button', 'Ask for an invoice')}
      </a>
      {/* For who has no mail program: the address to copy */}
      <p className="mt-2 text-center text-sm text-neutral-600"><span className="block select-all break-all font-medium">{SALES}</span>{t('payment:byInvoice.responseTime', 'We typically respond within 24 hours')}</p>
    </section>
  );
};
