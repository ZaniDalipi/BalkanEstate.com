import React from 'react';
import { useTranslation } from 'react-i18next';

export const DISCLAIMER =
  'This is an automated estimate based on the market information available to us. It is not a certified appraisal and should not be used for lending, legal or tax purposes. Actual sale prices depend on condition, negotiation and market timing.';

export const Disclaimer: React.FC = () => {
  const { t } = useTranslation('valuation');
  return (
    <p className="rounded-2xl bg-white/50 p-4 text-xs leading-relaxed text-neutral-600 ring-1 ring-slate-900/5">
      {t('v2.disclaimer', DISCLAIMER)}
    </p>
  );
};
