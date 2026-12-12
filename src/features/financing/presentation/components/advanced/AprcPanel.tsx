import React from 'react';
import { useTranslation } from 'react-i18next';

/** Nominal rate vs APRC, in plain words. No APRC is calculated here. */
const AprcPanel: React.FC = () => {
  const { t } = useTranslation('calculators');
  return (
    <dl className="space-y-3 text-sm text-neutral-800">
      <div>
        <dt className="font-semibold text-neutral-900">{t('financing.aprc.nominalTitle', { defaultValue: 'Nominal interest rate' })}</dt>
        <dd>{t('financing.aprc.nominal', { defaultValue: 'The interest rate used to calculate your loan installment. This calculator uses it.' })}</dd>
      </div>
      <div>
        <dt className="font-semibold text-neutral-900">{t('financing.aprc.aprcTitle', { defaultValue: 'APRC (annual percentage rate of charge)' })}</dt>
        <dd>{t('financing.aprc.aprc', { defaultValue: 'An annualized measure of borrowing costs that can include interest and applicable mandatory charges. Banks state it so offers can be compared. It is not used to calculate the installment.' })}</dd>
      </div>
      <p className="text-xs text-neutral-700">{t('financing.aprc.note', { defaultValue: 'You can enter each bank\'s stated APRC in "Compare bank offers". BalkanEstate does not calculate a regulatory APRC.' })}</p>
    </dl>
  );
};

export default AprcPanel;
