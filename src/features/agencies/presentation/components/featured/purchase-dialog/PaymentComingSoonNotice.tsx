import React from 'react';
import { useTranslation } from 'react-i18next';

/** Payments are not available yet: a coupon or the sales address instead. */
export const PaymentComingSoonNotice: React.FC = () => {
  const { t } = useTranslation(['agencies', 'common']);
  return (
    <div className="mb-6 bg-amber-50 border border-amber-200 rounded-xl p-4">
      <div className="flex gap-3 items-start">
        <div className="flex-shrink-0 mt-0.5">
          <span className="w-2.5 h-2.5 bg-amber-500 rounded-full  inline-block"></span>
        </div>
        <div>
          <p className="text-sm font-semibold text-amber-900 mb-1">
            {t('common:ui.featuredSubscriptionDialog.directPaymentsAreNotYet', 'Direct payments are not yet available')}
          </p>
          <p className="text-xs text-amber-800 leading-relaxed">
            {t('common:ui.featuredSubscriptionDialog.weAreCurrentlyLookingFor', 'We are currently looking for a payment provider to partner with us. You can activate your featured agency subscription for free using a coupon code, or contact us at')} <a href="mailto:sales@balkanestateai.com" className="underline font-medium">{t('common:ui.featuredSubscriptionDialog.salesBalkanestateaiCom', 'sales@balkanestateai.com')}</a> {t('common:ui.featuredSubscriptionDialog.toArrangeItManually', 'to arrange it manually.')}
          </p>
        </div>
      </div>
    </div>
  );
};
