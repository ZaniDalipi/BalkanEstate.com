import React from 'react';
import { useTranslation } from 'react-i18next';

/** Cancel and subscribe (only with a free coupon), and the terms note. */
export const PurchaseActions: React.FC<{ onClose: () => void; onSubscribe: () => void; loading: boolean; loadingProducts: boolean; freeWithCoupon: boolean }> = ({ onClose, onSubscribe, loading, loadingProducts, freeWithCoupon }) => {
  const { t } = useTranslation(['agencies', 'common']);
  return (
    <>
      <div className="flex gap-3">
        <button
          onClick={onClose}
          className="flex-1 px-6 py-3 border border-gray-300 text-neutral-700 font-semibold rounded-lg hover:bg-gray-50 transition-colors"
        >
          {t('common:cancel', 'Cancel')}
        </button>
        <button
          onClick={onSubscribe}
          disabled={loading || loadingProducts || !freeWithCoupon}
          className="flex-1 px-6 py-3 bg-primary text-white font-semibold rounded-lg hover:shadow-lg transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? t('agencies:featuredDialog.processing', 'Processing...') : freeWithCoupon
            ? t('agencies:featuredDialog.activateForFree', 'Activate for FREE')
            : t('common:ui.featuredSubscriptionDialog.paymentNotAvailableYet', 'Payment Not Available Yet')}
        </button>
      </div>

      <p className="text-xs text-neutral-500 text-center mt-4">
        {t('agencies:featuredDialog.bySubscribing', 'By subscribing, you agree to our terms and conditions.')}
        {freeWithCoupon ? (
          <span className="font-semibold text-green-600"> {t('agencies:featuredDialog.noPaymentRequired', 'No payment required - 100% discount applied!')}</span>
        ) : (
          <span className="text-amber-700"> {t('common:ui.featuredSubscriptionDialog.applyA100OffCoupon', 'Apply a 100% off coupon code to activate your featured subscription at no cost.')}</span>
        )}
      </p>
    </>
  );
};
