import { useCallback, useState } from 'react';
import type { PlanInterval } from '@/src/features/payments';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { tokenService } from '@/src/infrastructure/api/tokenService';
import { getProductsOrEmpty, reactivateSubscription, type ProductRole } from '../../data/subscriptionApi';
import { isYearlyOrAnnual, productLabel } from '../../domain/productLabels';

export interface ProductInfo {
  name: string;
  price: number;
  interval: PlanInterval;
  productId: string;
}

const ROLES: ProductRole[] = ['seller', 'buyer', 'agent'];

/** The plan to pay for: found in the seller, buyer, then agent plans, or named after its id at price 0. */
async function findProduct(productId: string): Promise<ProductInfo> {
  const withToken = !!tokenService.getAccessToken();
  for (const role of ROLES) {
    const match = (await getProductsOrEmpty(role, withToken)).find((p) => p.productId === productId);
    if (match) {
      return { name: match.name, price: match.price, interval: match.billingPeriod === 'yearly' ? 'year' : 'month', productId: match.productId };
    }
  }
  return { name: productLabel(productId), price: 0, interval: isYearlyOrAnnual(productId) ? 'year' : 'month', productId };
}

/**
 * Renewing an expired (or expiring) plan: first without a new payment; when the
 * server refuses, the plan is looked up and the checkout window opens. Without a
 * token (or a connection) the user goes to their account.
 */
export function useReactivation(productId: string, onDismissExpired: () => void, onPaymentSuccess: () => void) {
  const [showPaymentWindow, setShowPaymentWindow] = useState(false);
  const [productInfo, setProductInfo] = useState<ProductInfo | null>(null);
  const [loadingProduct, setLoadingProduct] = useState(false);

  const handlePaymentSuccess = useCallback(() => {
    setShowPaymentWindow(false);
    onPaymentSuccess();
    window.dispatchEvent(new Event('subscriptionUpdated'));
  }, [onPaymentSuccess]);

  const openCheckout = useCallback(async () => {
    setLoadingProduct(true);
    try {
      setProductInfo(await findProduct(productId));
      setShowPaymentWindow(true);
    } catch {
      navigate(paths.account());
    } finally {
      setLoadingProduct(false);
    }
  }, [productId]);

  const handleReactivate = useCallback(async () => {
    if (!productId) return;
    onDismissExpired();
    if (!tokenService.getAccessToken()) {
      navigate(paths.account());
      return;
    }
    setLoadingProduct(true);
    try {
      await reactivateSubscription(productId);
      handlePaymentSuccess();
      setLoadingProduct(false);
    } catch {
      await openCheckout();
    }
  }, [productId, onDismissExpired, handlePaymentSuccess, openCheckout]);

  return {
    showPaymentWindow, productInfo, loadingProduct, handleReactivate, handlePaymentSuccess,
    closePaymentWindow: () => setShowPaymentWindow(false),
  };
}
