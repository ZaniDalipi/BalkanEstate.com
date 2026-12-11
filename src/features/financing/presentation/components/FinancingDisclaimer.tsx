import React from 'react';
import { useTranslation } from 'react-i18next';

const FinancingDisclaimer: React.FC = () => {
  const { t } = useTranslation('calculators');
  return (
    <p className="text-xs leading-relaxed text-neutral-700">
      {t('financing.disclaimer', { defaultValue: 'This calculator provides an illustrative estimate in euros. Actual loan payments, interest rates, fees, exchange-rate exposure and eligibility depend on your bank and loan agreement. Future variable interest rates are not guaranteed.' })}
      {' '}
      {t('financing.notABank', { defaultValue: 'BalkanEstate is not a bank and does not provide loans, approvals or financing.' })}
    </p>
  );
};

export default FinancingDisclaimer;
