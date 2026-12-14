import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import type { PaymentWindowModel } from '../../hooks/usePaymentWindow';

/** The plan, its price after discounts, and the discount-code field. */
const PlanSummary: React.FC<{ m: PaymentWindowModel }> = ({ m }) => {
  const { t } = useTranslation(['payment', 'common']);
  const { planName, planPrice, planInterval, finalPrice, savings, discountPercent } = m;
  const { discountCode, setDiscountCode, validatingCode, codeValidation, appliedDiscountCode } = m.code;
  const handleValidateDiscountCode = m.code.validate;
  const handleRemoveDiscountCode = m.code.remove;
  return (
    <>
      {/* Plan Summary */}
      <div className={`rounded-lg sm:rounded-xl p-4 sm:p-6 border ${
        finalPrice === 0 || finalPrice < 0.01
          ? 'bg-gradient-to-br from-green-50 to-emerald-50 border-green-200'
          : 'bg-gradient-to-br from-neutral-50 to-neutral-100 border-neutral-200'
      }`}>
        <div className="flex justify-between items-start mb-3 sm:mb-4">
          <div>
            <h3 className="text-base sm:text-lg font-bold text-neutral-800">{planName}</h3>
            <p className="text-xs sm:text-sm text-neutral-500 capitalize">{planInterval === 'year' ? t('payment:checkout.billedYearly') : planInterval === 'month' ? t('payment:checkout.billedMonthly') : t('payment:checkout.billedOnce')}</p>
          </div>
          <div className="text-right">
            {(discountPercent > 0 || codeValidation?.valid) && (
              <>
                <p className="text-xs sm:text-sm text-neutral-400 line-through">€{planPrice.toFixed(2)}</p>
                <p className={`text-xl sm:text-2xl font-bold ${
                  finalPrice === 0 || finalPrice < 0.01 ? 'text-green-600' : 'text-primary'
                }`}>
                  {finalPrice === 0 || finalPrice < 0.01 ? t('payment:checkout.free') : `€${finalPrice.toFixed(2)}`}
                </p>
                <p className="text-[10px] sm:text-xs text-green-600 font-semibold">
                  {finalPrice === 0 || finalPrice < 0.01 ? t('payment:checkout.fullDiscount') : t('payment:checkout.save', { amount: savings.toFixed(2) })}
                </p>
              </>
            )}
            {discountPercent === 0 && !codeValidation?.valid && (
              <p className="text-xl sm:text-2xl font-bold text-primary">€{finalPrice.toFixed(2)}</p>
            )}
          </div>
        </div>

        {/* Discount Code Input */}
        {!appliedDiscountCode && (
          <div className="mb-3 sm:mb-4">
            <label className="block text-xs sm:text-sm font-medium text-neutral-700 mb-1.5 sm:mb-2">
              {t('payment:checkout.haveDiscountCode')}
            </label>
            <div className="flex gap-1.5 sm:gap-2">
              <input
                type="text"
                value={discountCode}
                onChange={(e) => {
                  const start = e.target.selectionStart;
                  const end = e.target.selectionEnd;
                  const el = e.target;
                  const upper = e.target.value.toUpperCase();
                  setDiscountCode(upper);
                  requestAnimationFrame(() => el.setSelectionRange(start, end));
                }}
                placeholder={t('payment:checkout.enterCode')}
                className="flex-1 min-w-0 px-2.5 sm:px-3 py-1.5 sm:py-2 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent text-xs sm:text-sm"
                onKeyPress={(e) => e.key === 'Enter' && handleValidateDiscountCode()}
                disabled={validatingCode}
              />
              <button
                onClick={handleValidateDiscountCode}
                disabled={validatingCode || !discountCode.trim()}
                className="flex-shrink-0 px-3 sm:px-4 py-1.5 sm:py-2 bg-primary text-white rounded-lg font-medium text-xs sm:text-sm hover:bg-primary-dark transition-colors disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
              >
                {validatingCode ? t('payment:checkout.checking') : t('payment:checkout.apply')}
              </button>
            </div>
            {codeValidation && !codeValidation.valid && (
              <p className="text-[10px] sm:text-xs text-red-600 mt-1">{codeValidation.message}</p>
            )}
          </div>
        )}

        {/* Applied Discount Code */}
        {appliedDiscountCode && codeValidation?.valid && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-2 sm:p-3 flex items-center justify-between gap-2 mb-2 sm:mb-3">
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

        {discountPercent > 0 && !appliedDiscountCode && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-2 sm:p-3 flex items-center gap-1.5 sm:gap-2">
            <SoftIcon name="check" className="w-5 h-5 sm:w-6 sm:h-6 flex-shrink-0" />
            <p className="text-xs sm:text-sm text-green-700 font-medium">
              {t('payment:checkout.discountApplied', { percent: discountPercent })}
            </p>
          </div>
        )}
      </div>
    </>
  );
};

export default PlanSummary;
