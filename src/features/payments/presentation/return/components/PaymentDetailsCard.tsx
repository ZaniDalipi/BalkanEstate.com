import React from 'react';
import { useTranslation } from 'react-i18next';
import type { PaymentDetails } from '../../../domain/paymentReturn';

/** Status, amount, email, provider, plan and reference of the payment. */
const PaymentDetailsCard: React.FC<{ paymentDetails: PaymentDetails; sessionId: string | null; orderId: string | null }> = ({ paymentDetails, sessionId, orderId }) => {
  const { t } = useTranslation(['payment']);
  return (
    <div className="bg-gradient-to-br from-neutral-50 to-neutral-100 rounded-xl p-6 mb-6 text-left border border-neutral-200">
      <h3 className="font-semibold text-neutral-800 mb-3">{t('success.details')}</h3>
      <div className="space-y-2 text-sm">
        <div className="flex justify-between">
          <span className="text-neutral-600">{t('success.status')}:</span>
          <span className="font-semibold text-green-600 capitalize">
            {paymentDetails.paymentStatus || t('success.paid')}
          </span>
        </div>
        {paymentDetails.amountTotal && (
          <div className="flex justify-between">
            <span className="text-neutral-600">{t('success.amount')}:</span>
            <span className="font-semibold text-neutral-800">
              €{paymentDetails.amountTotal.toFixed(2)}
            </span>
          </div>
        )}
        {paymentDetails.customerEmail && (
          <div className="flex justify-between">
            <span className="text-neutral-600">{t('success.email')}:</span>
            <span className="font-medium text-neutral-800 truncate ml-2">
              {paymentDetails.customerEmail}
            </span>
          </div>
        )}
        {paymentDetails.provider && (
          <div className="flex justify-between">
            <span className="text-neutral-600">{t('payment:ui.paymentSuccess.provider', 'Provider:')}</span>
            <span className="font-medium text-neutral-800 capitalize">
              {paymentDetails.provider === 'web' ? t('payment:ui.paymentSuccess.onlinePayment', 'Online Payment') : t('payment:ui.paymentSuccess.paymentProvider', 'Payment Provider')}
            </span>
          </div>
        )}
        {paymentDetails.subscription && (
          <>
            <div className="flex justify-between mt-4 pt-4 border-t border-neutral-300">
              <span className="text-neutral-600">{t('success.plan')}:</span>
              <span className="font-semibold text-neutral-800">
                {paymentDetails.subscription.plan}
              </span>
            </div>
            {paymentDetails.subscription.expiresAt && (
              <div className="flex justify-between">
                <span className="text-neutral-600">{t('success.validUntil')}:</span>
                <span className="font-medium text-neutral-800">
                  {new Date(paymentDetails.subscription.expiresAt).toLocaleDateString()}
                </span>
              </div>
            )}
          </>
        )}
        {(sessionId || orderId) && (
          <div className="flex justify-between mt-4 pt-4 border-t border-neutral-300">
            <span className="text-neutral-500 text-xs">
              {sessionId ? t('success.sessionId') : t('payment:ui.paymentSuccess.orderId', 'Order ID')}:
            </span>
            <span className="font-mono text-xs text-neutral-400 truncate ml-2 max-w-[200px]">
              {sessionId || orderId}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};

export default PaymentDetailsCard;
