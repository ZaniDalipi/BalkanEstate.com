import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { usePublicProducts } from '@/src/shared/query/hooks/useProducts';
import { createFeaturedSubscription } from '../../../../data/agencyApi';
import { validateCouponForPrice } from '../../../../data/couponApi';
import { serverErrorField } from '../../../httpError';
import { buildFeaturedPlans, isFeaturedProduct, isFreeWithCoupon, type FeaturedDuration } from '../../../../domain/featuredDurations';

interface PurchaseOptions {
  isOpen: boolean;
  onClose: () => void;
  agencyId: string;
  onSuccess?: () => void;
}

/** The featured-plan purchase: the chosen duration, the plans, the coupon and subscribing. */
export function useFeaturedPurchase({ isOpen, onClose, agencyId, onSuccess }: PurchaseOptions) {
  const { t } = useTranslation(['agencies', 'common']);
  const [selectedDuration, setSelectedDuration] = useState<FeaturedDuration>(28);
  const [couponCode, setCouponCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [couponApplied, setCouponApplied] = useState(false);
  const [finalPrice, setFinalPrice] = useState<number | null>(null);
  const [discountAmount, setDiscountAmount] = useState(0);
  const [validatingCoupon, setValidatingCoupon] = useState(false);

  // The featured plans' prices and features, loaded when the dialog opens.
  const { data: products = [], isPending: loadingProducts } = usePublicProducts(undefined, { enabled: isOpen });
  const featuredProducts = useMemo(() => products.filter(isFeaturedProduct), [products]);

  // Build duration-based pricing from DB products or use fallback
  const durationOptions = useMemo(() => buildFeaturedPlans({
    week1: t('agencies:featuredDialog.duration1week', '1 Week'),
    weeks2: t('agencies:featuredDialog.duration2weeks', '2 Weeks'),
    weeks4: t('agencies:featuredDialog.duration4weeks', '4 Weeks'),
    days90: t('agencies:featuredDialog.duration90days', '90 Days'),
    popular: t('agencies:featuredDialog.badgePopular', 'POPULAR'),
    bestValue: t('agencies:featuredDialog.badgeBestValue', 'BEST VALUE'),
  }, featuredProducts), [featuredProducts, t]);

  // Get features for selected plan from DB or default
  const selectedFeatures = useMemo(() => {
    const planFeatures = durationOptions[selectedDuration]?.features || [];
    if (planFeatures.length > 0) {
      return planFeatures;
    }
    return [
      t('agencies:featured.subscription.featuredInDirectory', 'Featured in agency directory'),
      t('agencies:featured.subscription.priorityInSearch', 'Priority in search results'),
      t('agencies:featured.subscription.homepageCarousel', 'Homepage agency carousel'),
      t('agencies:featured.subscription.featuredBadge', 'Featured badge on profile'),
      t('agencies:featured.subscription.boostedVisibility', 'Boosted visibility everywhere'),
    ];
  }, [selectedDuration, durationOptions, t]);

  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) {
      setError(t('agencies:payment.invalidCoupon', 'Please enter a coupon code'));
      return;
    }

    try {
      setValidatingCoupon(true);
      setError(null);

      const data = await validateCouponForPrice({
        couponCode: couponCode.toUpperCase(),
        price: durationOptions[selectedDuration].price,
        tier: 'featured',
      }).catch(err => {
        throw new Error(serverErrorField(err, t('agencies:coupon.errors.invalidCoupon', 'Invalid coupon')));
      });

      setFinalPrice(data.finalPrice ?? null);
      setDiscountAmount(data.discount ?? 0);
      setCouponApplied(true);
      setError(null);
    } catch (err) {
      setError((err instanceof Error && err.message) || t('agencies:payment.couponError', 'Failed to apply coupon'));
      setCouponApplied(false);
      setFinalPrice(null);
      setDiscountAmount(0);
    } finally {
      setValidatingCoupon(false);
    }
  };

  const handleSubscribe = async () => {
    try {
      setLoading(true);
      setError(null);

      await createFeaturedSubscription(agencyId, {
        interval: `${selectedDuration}days`,
        couponCode: couponCode || undefined,
        startTrial: false,
      });

      // Free or paid, the same follows (payment is not available yet).
      setSuccess(true);
      setTimeout(() => {
        onSuccess?.();
        onClose();
      }, 1500);
    } catch (err) {
      setError((err instanceof Error && err.message) || t('agencies:payment.error', 'Failed to create subscription'));
    } finally {
      setLoading(false);
    }
  };

  const handleCouponChange = (value: string) => {
    setCouponCode(value.toUpperCase());
    setCouponApplied(false);
    setFinalPrice(null);
  };

  return {
    selectedDuration, setSelectedDuration, couponCode, loading, error, success, couponApplied, finalPrice,
    discountAmount, validatingCoupon, loadingProducts, durationOptions, selectedFeatures,
    freeWithCoupon: isFreeWithCoupon(couponApplied, finalPrice),
    handleApplyCoupon, handleSubscribe, handleCouponChange,
  };
}
