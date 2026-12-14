import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import PlanSummary from './PlanSummary';
import SecurityNotice from './SecurityNotice';
import PaymentMethodBadges from './PaymentMethodBadges';
import TaxNotice from './TaxNotice';
import TermsCheckbox from './TermsCheckbox';
import CheckoutActions from './CheckoutActions';
import TrustBadges from './TrustBadges';
import type { PaymentWindowModel } from '../../hooks/usePaymentWindow';

/** The checkout: plan summary, notices, terms and the pay button. */
const CheckoutForm: React.FC<{ m: PaymentWindowModel }> = ({ m }) => {
  const { t } = useTranslation(['payment', 'common']);
  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="text-center pb-3 sm:pb-4 border-b border-neutral-200">
        <SoftIcon name="creditCard" className="w-12 h-12 sm:w-16 sm:h-16 mx-auto mb-3 sm:mb-4" />
        <h2 className="text-lg sm:text-2xl font-bold text-neutral-800 mb-1 sm:mb-2">{t('payment:checkout.secureCheckout')}</h2>
        <p className="text-xs sm:text-sm text-neutral-500">{t('payment:checkout.secureCheckoutDescription')}</p>
      </div>

      <PlanSummary m={m} />

      <SecurityNotice m={m} />

      <PaymentMethodBadges m={m} />

      <TaxNotice m={m} />

      <TermsCheckbox m={m} />

      <CheckoutActions m={m} />

      <TrustBadges />
    </div>
  );
};

export default CheckoutForm;
