import React from 'react';
import { useTranslation } from 'react-i18next';
import Modal from '@/src/shared/components/classic/Modal';
import { isFreeCheckout } from '../../../../domain/checkout';
import CardsIllustration from './CardsIllustration';
import FreeActivationSection from './FreeActivationSection';
import CouponOption from './CouponOption';
import SelfPaymentCard from './SelfPaymentCard';
import ContactSalesCard from './ContactSalesCard';
import type { PaymentWindowModel } from '../../hooks/usePaymentWindow';

/** Before payments launch: activate with a 100% code, or use a coupon, or contact sales. */
const ComingSoonView: React.FC<{ m: PaymentWindowModel }> = ({ m }) => {
  const { t } = useTranslation(['payment', 'common']);
  const { isOpen, onClose, planName, planPrice, planInterval, finalPrice } = m;
  const canActivateFree = isFreeCheckout(finalPrice);
  return (
    <Modal isOpen={isOpen} onClose={onClose} title="" fullScreenOnMobile>
      <div className="max-w-md mx-auto">
        <div className="space-y-4 sm:space-y-5">
          {/* Header with illustration */}
          <div className="text-center pb-3 sm:pb-4 border-b border-neutral-200">
            {/* Payment illustration */}
            <CardsIllustration />

            <h2 className="text-xl sm:text-2xl font-bold text-neutral-800 mb-1 sm:mb-2">
              {canActivateFree ? t('payment:checkout.activateFreeSubscription') : t('payment:checkout.subscribeTo', { plan: planName })}
            </h2>
            <p className="text-xs sm:text-sm text-neutral-500">
              {canActivateFree
                ? t('payment:checkout.coupon100Off')
                : t('payment:checkout.priceDescription', { price: planPrice.toFixed(2), interval: planInterval })}
            </p>
          </div>

          {/* Free activation flow - show when coupon makes it free */}
          {canActivateFree && <FreeActivationSection m={m} />}

          {/* Normal flow - coupon or contact */}
          {!canActivateFree && (
            <>
              <CouponOption m={m} />
              <SelfPaymentCard />
              <ContactSalesCard />
            </>
          )}

          {/* Close */}
          <button
            onClick={onClose}
            className="w-full py-2 sm:py-3 text-neutral-600 hover:text-neutral-800 font-medium text-sm sm:text-base transition-colors"
          >
            {t('common:close')}
          </button>
        </div>
      </div>
    </Modal>
  );
};

export default ComingSoonView;
