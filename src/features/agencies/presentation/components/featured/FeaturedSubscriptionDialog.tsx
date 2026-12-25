import React from 'react';
import { useTranslation } from 'react-i18next';
import Modal from '@/src/shared/components/classic/Modal';
import { SoftIcon } from '@/src/shared/illustrations';
import { useFeaturedPurchase } from './purchase-dialog/useFeaturedPurchase';
import { FeaturedPurchaseSuccess } from './purchase-dialog/FeaturedPurchaseSuccess';
import { FeaturedDialogHeader } from './purchase-dialog/FeaturedDialogHeader';
import { PlansLoading } from './purchase-dialog/PlansLoading';
import { DurationPicker } from './purchase-dialog/DurationPicker';
import { FeaturesIncluded } from './purchase-dialog/FeaturesIncluded';
import { PaymentComingSoonNotice } from './purchase-dialog/PaymentComingSoonNotice';
import { CouponField } from './purchase-dialog/CouponField';
import { CouponAppliedBox } from './purchase-dialog/CouponAppliedBox';
import { PurchaseActions } from './purchase-dialog/PurchaseActions';

interface FeaturedSubscriptionDialogProps {
  isOpen: boolean;
  onClose: () => void;
  agencyId: string;
  onSuccess?: () => void;
}

const FeaturedSubscriptionDialog: React.FC<FeaturedSubscriptionDialogProps> = ({
  isOpen,
  onClose,
  agencyId,
  onSuccess,
}) => {
  const { t } = useTranslation(['agencies', 'common']);
  const purchase = useFeaturedPurchase({ isOpen, onClose, agencyId, onSuccess });
  const { durationOptions, selectedDuration, couponApplied, finalPrice, error, success, loadingProducts } = purchase;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={t('agencies:featuredDialog.title', 'Featured Agency Subscription')}
      maxWidth="max-w-2xl"
    >
      <div className="p-6">
        {success ? (
          <FeaturedPurchaseSuccess />
        ) : (
          <>
            {/* Header */}
            <FeaturedDialogHeader />

            {/* Loading Products */}
            {loadingProducts ? (
              <PlansLoading />
            ) : (
              <>
                {/* Duration-based Pricing Options */}
                <DurationPicker options={durationOptions} selected={selectedDuration} onSelect={purchase.setSelectedDuration} />

                {/* Features - Dynamic from DB */}
                <FeaturesIncluded features={purchase.selectedFeatures} />
              </>
            )}

            {/* Payment Coming Soon Notice */}
            <PaymentComingSoonNotice />

            {/* Coupon Code */}
            <CouponField
              couponCode={purchase.couponCode}
              validatingCoupon={purchase.validatingCoupon}
              loadingProducts={purchase.loadingProducts}
              onCouponChange={purchase.handleCouponChange}
              onApply={purchase.handleApplyCoupon}
            />

            {/* Coupon Applied Success */}
            {couponApplied && finalPrice !== null && (
              <CouponAppliedBox
                originalPrice={durationOptions[selectedDuration].price}
                discountAmount={purchase.discountAmount}
                finalPrice={finalPrice}
              />
            )}

            {/* Error */}
            {error && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-3 mb-4 flex items-center gap-2">
                <SoftIcon name="warning" className="w-6 h-6 flex-shrink-0" />
                <p className="text-sm text-red-800">{error}</p>
              </div>
            )}

            {/* Actions */}
            <PurchaseActions
              onClose={onClose}
              onSubscribe={purchase.handleSubscribe}
              loading={purchase.loading}
              loadingProducts={purchase.loadingProducts}
              freeWithCoupon={purchase.freeWithCoupon}
            />
          </>
        )}
      </div>
    </Modal>
  );
};

export default FeaturedSubscriptionDialog;
