import React from 'react';
import { useTranslation } from 'react-i18next';
import { CheckCircleIcon } from '@/constants';
import { SoftIcon } from '@/src/shared/illustrations';
import type { PaymentWindowModel } from '../../hooks/usePaymentWindow';

/** A 100% code makes the plan free: the summary, the applied code and the activate button. */
const FreeActivationSection: React.FC<{ m: PaymentWindowModel }> = ({ m }) => {
  const { t } = useTranslation(['payment', 'common']);
  const { planName, planPrice, planInterval } = m;
  const { codeValidation, appliedDiscountCode } = m.code;
  const handleRemoveDiscountCode = m.code.remove;
  const handlePayment = m.submit.pay;
  const isProcessing = m.submit.isProcessing;
  return (
    <>
      {/* Plan Summary */}
      <div className="rounded-lg sm:rounded-xl p-4 sm:p-5 border bg-gradient-to-br from-green-50 to-emerald-50 border-green-200">
        <div className="flex justify-between items-start mb-3">
          <div>
            <h3 className="text-base sm:text-lg font-bold text-neutral-800">{planName}</h3>
            <p className="text-xs sm:text-sm text-neutral-500 capitalize">{planInterval === 'year' ? t('payment:checkout.billedYearly') : planInterval === 'month' ? t('payment:checkout.billedMonthly') : t('payment:checkout.billedOnce')}</p>
          </div>
          <div className="text-right">
            <p className="text-xs sm:text-sm text-neutral-400 line-through">€{planPrice.toFixed(2)}</p>
            <p className="text-xl sm:text-2xl font-bold text-green-600">{t('payment:checkout.free')}</p>
            <p className="text-[10px] sm:text-xs text-green-600 font-semibold">{t('payment:checkout.fullDiscount')}</p>
          </div>
        </div>

        {/* Applied Discount Code */}
        {appliedDiscountCode && codeValidation?.valid && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-2 sm:p-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 sm:gap-2">
              <SoftIcon name="check" className="w-5 h-5 sm:w-6 sm:h-6 flex-shrink-0" />
              <div>
                <p className="text-xs sm:text-sm text-green-700 font-medium">
                  {t('payment:checkout.codeApplied', { code: appliedDiscountCode })}
                </p>
                <p className="text-[10px] sm:text-xs text-green-600">{codeValidation.message}</p>
              </div>
            </div>
            <button
              onClick={handleRemoveDiscountCode}
              className="text-green-700 hover:text-green-900 text-[10px] sm:text-xs font-medium"
            >
              {t('payment:checkout.remove')}
            </button>
          </div>
        )}
      </div>

      {/* Free activation info */}
      <div className="bg-green-50 border border-green-200 rounded-lg p-3 sm:p-4">
        <div className="flex gap-2 sm:gap-3">
          <SoftIcon name="check" className="w-6 h-6 sm:w-7 sm:h-7 flex-shrink-0" />
          <div className="flex-1">
            <p className="text-xs sm:text-sm font-semibold text-green-900 mb-0.5 sm:mb-1">{t('payment:checkout.freeSubscriptionReady')}</p>
            <p className="text-[10px] sm:text-xs text-green-700 leading-relaxed">
              {t('payment:checkout.freeSubscriptionReadyDescription')}
            </p>
          </div>
        </div>
      </div>

      {/* Activate button */}
      <button
        type="button"
        onClick={handlePayment}
        disabled={isProcessing}
        className="w-full py-3 sm:py-4 px-4 sm:px-6 rounded-lg sm:rounded-xl font-bold text-sm sm:text-lg shadow-lg bg-gradient-to-r from-green-500 to-emerald-600 text-white hover:shadow-xl transform hover:-translate-y-0.5 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
      >
        {isProcessing ? (
          <>
            <div className="animate-spin rounded-full h-4 w-4 sm:h-5 sm:w-5 border-2 border-white border-t-transparent"></div>
            <span>{t('payment:checkout.activating')}</span>
          </>
        ) : (
          <>
            <CheckCircleIcon className="w-4 h-4 sm:w-5 sm:h-5" />
            <span>{t('payment:checkout.activateFreeSubscription')}</span>
          </>
        )}
      </button>
    </>
  );
};

export default FreeActivationSection;
