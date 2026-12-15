import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import type { PaymentWindowModel } from '../../hooks/usePaymentWindow';

/** Taxes may apply (paid plans only). */
const TaxNotice: React.FC<{ m: PaymentWindowModel }> = ({ m }) => {
  const { t } = useTranslation(['payment', 'common']);
  const { finalPrice } = m;
  return (
    <>
      {/* Tax/VAT Notice */}
      {finalPrice > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 sm:p-4 flex gap-2 sm:gap-3">
          <SoftIcon name="info" className="w-5 h-5 sm:w-6 sm:h-6 flex-shrink-0" />
          <div className="flex-1">
            <p className="text-xs sm:text-sm font-semibold text-amber-900 mb-0.5 sm:mb-1">
              {t('payment:taxNotice.title')}
            </p>
            <p className="text-[10px] sm:text-xs text-amber-700 leading-relaxed">
              {t('payment:taxNotice.description')}
            </p>
          </div>
        </div>
      )}
    </>
  );
};

export default TaxNotice;
