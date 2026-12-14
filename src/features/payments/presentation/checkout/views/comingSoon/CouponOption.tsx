import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import type { PaymentWindowModel } from '../../hooks/usePaymentWindow';

/** The "have a coupon?" option: the plan price and the code field. */
const CouponOption: React.FC<{ m: PaymentWindowModel }> = ({ m }) => {
  const { t } = useTranslation(['payment', 'common']);
  const { planName, planPrice, planInterval, finalPrice, savings, showCouponInput, toggleCouponInput } = m;
  const { discountCode, setDiscountCode, validatingCode, codeValidation, appliedDiscountCode } = m.code;
  const handleValidateDiscountCode = m.code.validate;
  const handleRemoveDiscountCode = m.code.remove;
  return (
    <div className="rounded-lg sm:rounded-xl border border-primary/20 bg-primary/5 overflow-hidden">
      <button
        type="button"
        onClick={() => toggleCouponInput()}
        className="w-full p-3 sm:p-4 flex items-center justify-between gap-3 hover:bg-primary/10 transition-colors"
      >
        <div className="flex items-center gap-2 sm:gap-3">
          <SoftIcon name="ticket" className="w-9 h-9 sm:w-10 sm:h-10 flex-shrink-0" />
          <div className="text-left">
            <p className="text-sm sm:text-base font-semibold text-neutral-800">{t('payment:checkout.haveCoupon')}</p>
            <p className="text-[10px] sm:text-xs text-neutral-500">{t('payment:checkout.enterCodeToActivate')}</p>
          </div>
        </div>
        <svg className={`w-4 h-4 sm:w-5 sm:h-5 text-neutral-400 transition-transform ${showCouponInput ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {showCouponInput && (
        <div className="px-3 sm:px-4 pb-3 sm:pb-4 border-t border-primary/10">
          <div className="pt-3 sm:pt-4">
            {/* Plan summary */}
            <div className="flex justify-between items-start mb-3">
              <div>
                <h3 className="text-sm sm:text-base font-bold text-neutral-800">{planName}</h3>
                <p className="text-xs text-neutral-500 capitalize">{planInterval === 'year' ? t('payment:checkout.billedYearly') : planInterval === 'month' ? t('payment:checkout.billedMonthly') : t('payment:checkout.billedOnce')}</p>
              </div>
              <div className="text-right">
                {codeValidation?.valid ? (
                  <>
                    <p className="text-xs text-neutral-400 line-through">€{planPrice.toFixed(2)}</p>
                    <p className="text-lg sm:text-xl font-bold text-primary">€{finalPrice.toFixed(2)}</p>
                    <p className="text-[10px] text-green-600 font-semibold">{t('payment:checkout.save', { amount: savings.toFixed(2) })}</p>
                  </>
                ) : (
                  <p className="text-lg sm:text-xl font-bold text-neutral-700">€{planPrice.toFixed(2)}</p>
                )}
              </div>
            </div>

            {/* Coupon input */}
            {!appliedDiscountCode && (
              <div className="mb-3">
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
                    placeholder={t('payment:checkout.enterCouponCode')}
                    className="flex-1 min-w-0 px-2.5 sm:px-3 py-2 sm:py-2.5 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent text-sm"
                    onKeyPress={(e) => e.key === 'Enter' && handleValidateDiscountCode()}
                    disabled={validatingCode}
                  />
                  <button
                    onClick={handleValidateDiscountCode}
                    disabled={validatingCode || !discountCode.trim()}
                    className="flex-shrink-0 px-4 sm:px-5 py-2 sm:py-2.5 bg-primary text-white rounded-lg font-semibold text-sm hover:bg-primary-dark transition-colors disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
                  >
                    {validatingCode ? t('payment:checkout.checking') : t('payment:checkout.apply')}
                  </button>
                </div>
                {codeValidation && !codeValidation.valid && (
                  <p className="text-xs text-red-600 mt-1.5">{codeValidation.message}</p>
                )}
              </div>
            )}

            {/* Applied code */}
            {appliedDiscountCode && codeValidation?.valid && (
              <div className="bg-green-50 border border-green-200 rounded-lg p-2.5 flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2">
                  <SoftIcon name="check" className="w-5 h-5 sm:w-6 sm:h-6 flex-shrink-0" />
                  <div>
                    <p className="text-xs sm:text-sm text-green-700 font-medium">{t('payment:checkout.codeApplied', { code: appliedDiscountCode })}</p>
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
        </div>
      )}
    </div>
  );
};

export default CouponOption;
