import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';

/** SSL, PCI and secure-payment badges. */
const TrustBadges: React.FC = () => {
  const { t } = useTranslation(['payment', 'common']);
  return (
    <>
      {/* Trust Badges */}
      <div className="pt-3 sm:pt-4 border-t border-neutral-200">
        <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-4 text-[10px] sm:text-xs text-neutral-400">
          <div className="flex items-center gap-1">
            <SoftIcon name="lock" className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span>{t('payment:checkout.sslSecured')}</span>
          </div>
          <span className="hidden sm:inline">•</span>
          <div className="flex items-center gap-1">
            <SoftIcon name="shield" className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span>{t('payment:checkout.pciCompliant')}</span>
          </div>
          <span className="hidden sm:inline">•</span>
          <span>{t('payment:checkout.securePayment')}</span>
        </div>
      </div>
    </>
  );
};

export default TrustBadges;
