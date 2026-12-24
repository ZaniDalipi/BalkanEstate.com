/** Invalidate an area's admin and public caches together, so the whole app stays in sync. */
import { useQueryClient } from '@tanstack/react-query';
import {
  getProductInvalidationKeys,
  getUserInvalidationKeys,
  getDiscountInvalidationKeys,
  getPromotionPlanInvalidationKeys,
} from '@/src/shared/query/queryKeys';

type QueryClient = ReturnType<typeof useQueryClient>;

/**
 * Helper function to invalidate all product-related caches across the app
 */
export function invalidateAllProductCaches(queryClient: QueryClient) {
  getProductInvalidationKeys().forEach((key) => {
    queryClient.invalidateQueries({ queryKey: key });
  });
}

/**
 * Helper function to invalidate all user-related caches across the app
 */
export function invalidateAllUserCaches(queryClient: QueryClient) {
  getUserInvalidationKeys().forEach((key) => {
    queryClient.invalidateQueries({ queryKey: key });
  });
}

/**
 * Helper function to invalidate all discount-related caches across the app
 */
export function invalidateAllDiscountCaches(queryClient: QueryClient) {
  getDiscountInvalidationKeys().forEach((key) => {
    queryClient.invalidateQueries({ queryKey: key });
  });
}

/**
 * Helper function to invalidate all promotion plan caches across the app
 */
export function invalidateAllPromotionPlanCaches(queryClient: QueryClient) {
  getPromotionPlanInvalidationKeys().forEach((key) => {
    queryClient.invalidateQueries({ queryKey: key });
  });
}

/**
 * useRefreshAdminData - Force refresh all admin data AND public data
 * Useful for manual refresh buttons - ensures full app sync
 */
export function useRefreshAdminData() {
  const queryClient = useQueryClient();

  return () => {
    // Invalidate ALL caches across the entire app
    invalidateAllProductCaches(queryClient);
    invalidateAllUserCaches(queryClient);
    invalidateAllDiscountCaches(queryClient);
    invalidateAllPromotionPlanCaches(queryClient);
  };
}
