import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';

/** Subscribe through the sales team meanwhile. */
const ContactSalesCard: React.FC = () => {
  const { t } = useTranslation(['payment', 'common']);
  return (
    <div className="rounded-lg sm:rounded-xl border border-neutral-200 bg-white p-3 sm:p-4">
      <p className="text-xs sm:text-sm text-neutral-600 mb-2.5">
        {t('payment:comingSoon.contactSalesDescription')}
      </p>
      <a
        href="mailto:sales@balkanestateai.com?subject=Subscription%20Request%20-%20BalkanEstate"
        className="inline-flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-primary to-indigo-600 text-white font-semibold rounded-lg hover:from-primary-dark hover:to-indigo-700 transition-all shadow-md hover:shadow-lg text-sm"
      >
        <SoftIcon name="envelope" className="w-5 h-5" />
        {t('payment:ui.paymentWindow.salesBalkanestateaiCom', 'sales@balkanestateai.com')}
      </a>
      <p className="text-[10px] sm:text-xs text-neutral-400 mt-2">{t('payment:comingSoon.responseTime')}</p>
    </div>
  );
};

export default ContactSalesCard;
