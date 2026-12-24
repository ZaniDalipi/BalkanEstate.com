/** Admin › Pricing: the products query and its mutations. */
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getProducts, updateProduct, toggleProductStatus, toggleProductVisibility, Product } from '../../../data/productAdminApi';
import { adminDataKeys } from './adminDataKeys';
import { invalidateAllProductCaches } from './cacheInvalidation';

/**
 * useProducts - Fetches and subscribes to products data (admin view - all products)
 * Automatically refetches on window focus and at intervals for real-time updates
 *
 * Similar to: viewModel.products.collectAsState()
 */
export function useProducts() {
  return useQuery({
    queryKey: adminDataKeys.products(),
    queryFn: async () => {
      const response = await getProducts();
      return response.products ?? [];
    },
    staleTime: 2 * 60 * 1000, // 2 minutes - pricing data rarely changes
    gcTime: 10 * 60 * 1000, // 10 minutes
    refetchOnWindowFocus: true,
  });
}


/**
 * useUpdateProduct - Mutation hook for updating products
 * Forces immediate refetch after mutation for guaranteed UI sync
 *
 * Similar to: viewModel.updateProduct(product)
 */
export function useUpdateProduct() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ productId, data }: { productId: string; data: Partial<Product> }) =>
      updateProduct(productId, data),

    onError: () => {
      // Error removed
    },

    onSettled: () => {
      invalidateAllProductCaches(queryClient);
    },
  });
}

/**
 * useToggleProductStatus - Toggle product active/inactive
 */
export function useToggleProductStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (productId: string) => toggleProductStatus(productId),
    onSettled: () => {
      invalidateAllProductCaches(queryClient);
    },
  });
}

/**
 * useToggleProductVisibility - Toggle product visibility
 */
export function useToggleProductVisibility() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (productId: string) => toggleProductVisibility(productId),
    onSettled: () => {
      invalidateAllProductCaches(queryClient);
    },
  });
}
