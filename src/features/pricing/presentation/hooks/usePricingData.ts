import { useQuery } from '@tanstack/react-query';
import { tokenService } from '@/src/infrastructure/api';
import { fetchMyListings, fetchProducts, fetchPromotionPlans } from '../../data/pricingApi';
import { pricingKeys } from '../../data/pricingKeys';
import { productsForRole, splitPromotionPlans } from '../../domain/productCatalogue';
import type { PricingTab } from '../../domain/pricingTypes';

/** The whole product catalogue: fetched once, shared by every tab. */
export function useProducts() {
  return useQuery({
    queryKey: pricingKeys.products(),
    queryFn: fetchProducts,
    staleTime: 5 * 60 * 1000, // products rarely change mid-session
    gcTime: 10 * 60 * 1000,
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
    retry: 3,
  });
}

/** Listing and agency promotion plans and special offers (also used by the home page). */
export function usePromotionPlans() {
  return useQuery({
    queryKey: pricingKeys.promotionPlans(),
    queryFn: fetchPromotionPlans,
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
    retry: 3,
  });
}

/** The signed-in user's listings (only asked for while `enabled` and a token is held). */
export function useUserListings(enabled: boolean) {
  const token = typeof window !== 'undefined' ? tokenService.getAccessToken() : null;
  return useQuery({
    queryKey: pricingKeys.userListings(),
    queryFn: fetchMyListings,
    enabled: enabled && !!token,
    staleTime: 10 * 1000,
    gcTime: 60 * 1000,
    refetchOnWindowFocus: true,
  });
}

/** Everything the pricing page loads, narrowed to the active tab. */
export function usePricingPageData(activeTab: PricingTab, isAuthenticated: boolean) {
  const productsQuery = useProducts();
  const promotionPlansQuery = usePromotionPlans();
  const userListingsQuery = useUserListings(activeTab === 'listing' && isAuthenticated);
  const allProducts = productsQuery.data || [];

  return {
    // `products` is the active tab's slice; `allProducts` is the full catalogue, for
    // plans a tab offers outside its own role (the agency tab's Enterprise plan).
    products: productsForRole(allProducts, activeTab),
    allProducts,
    isLoadingProducts: productsQuery.isLoading,
    productsError: productsQuery.error,
    ...splitPromotionPlans(promotionPlansQuery.data || []),
    isLoadingPromotionPlans: promotionPlansQuery.isLoading,
    userListings: userListingsQuery.data || [],
    isLoadingUserListings: userListingsQuery.isLoading,
    isRefetching: productsQuery.isRefetching || promotionPlansQuery.isRefetching,
  };
}
