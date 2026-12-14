import { useCallback, useEffect, useState } from 'react';
import { tokenService } from '@/src/infrastructure/api/tokenService';
import { getCurrentSubscription, getProductsOrEmpty } from '../../../data/subscriptionApi';
import { mergeProductLists } from '../../../domain/plans';
import type { ProductData, SubscriptionData } from '../../../domain/subscriptionTypes';

const POLL_MS = 30_000;

/**
 * The plans and the signed-in user's subscription. The subscription is reloaded
 * every 30 s, after a payment or subscription change elsewhere in the app, and
 * when the user's agency or tier changes; a revoked agency plan clears it first.
 * `reload()` also asks the plans again.
 */
export function useSubscriptionData(agencyId: string | undefined, subscriptionTier: string | undefined) {
  const [loading, setLoading] = useState(true);
  const [subscription, setSubscription] = useState<SubscriptionData | null>(null);
  const [products, setProducts] = useState<ProductData[]>([]);
  const [refreshKey, setRefreshKey] = useState(0);
  const bumpRefresh = useCallback(() => setRefreshKey((k) => k + 1), []);

  const fetchProducts = useCallback(async () => {
    try {
      const lists = await Promise.all([getProductsOrEmpty('seller'), getProductsOrEmpty('buyer'), getProductsOrEmpty('agent')]);
      const all = mergeProductLists(lists);
      if (all.length > 0) setProducts(all);
    } catch {
      // No connection: keep the plans we have
    }
  }, []);

  const fetchSubscription = useCallback(async () => {
    try {
      if (!tokenService.getAccessToken()) return;
      setSubscription(await getCurrentSubscription());
    } catch {
      // Keep what is shown
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProducts();
    fetchSubscription();
    const interval = setInterval(fetchSubscription, POLL_MS);
    return () => clearInterval(interval);
  }, [fetchProducts, fetchSubscription, refreshKey]);

  useEffect(() => {
    const reload = () => {
      bumpRefresh();
      fetchSubscription();
    };
    const revoked = () => {
      setSubscription(null);
      reload();
    };
    window.addEventListener('paymentSuccess', reload);
    window.addEventListener('subscriptionUpdated', reload);
    window.addEventListener('subscriptionRevoked', revoked);
    return () => {
      window.removeEventListener('paymentSuccess', reload);
      window.removeEventListener('subscriptionUpdated', reload);
      window.removeEventListener('subscriptionRevoked', revoked);
    };
  }, [fetchSubscription, bumpRefresh]);

  useEffect(() => {
    setSubscription(null);
    fetchSubscription();
  }, [agencyId, subscriptionTier, fetchSubscription]);

  return { loading, setLoading, subscription, products, refreshKey, bumpRefresh, fetchSubscription };
}
