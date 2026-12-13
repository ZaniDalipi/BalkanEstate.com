import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import { GLASS_INSET } from './glassStyles';

const FinancingDisclaimer: React.FC = () => {
  const { t } = useTranslation('calculators');
  return (
    <p className={`${GLASS_INSET} flex gap-2.5 p-3.5 text-xs leading-relaxed text-neutral-600`}>
      <SoftIcon name="shield" className="h-6 w-6 flex-shrink-0" />
      <span>
      {t('financing.disclaimer', { defaultValue: 'This calculator provides an illustrative estimate in euros. Actual loan payments, interest rates, fees, exchange-rate exposure and eligibility depend on your bank and loan agreement. Future variable interest rates are not guaranteed.' })}
      {' '}
      {t('financing.notABank', { defaultValue: 'BalkanEstate is not a bank and does not provide loans, approvals or financing.' })}
      </span>
    </p>
  );
};

export default FinancingDisclaimer;
