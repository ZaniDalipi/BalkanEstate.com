/** Admin › Pricing: the products on sale. */
import { apiRequest } from '@/src/infrastructure/api';

import type { Product } from '../domain/pricingProduct';
export type { Product } from '../domain/pricingProduct';

export const getProducts = async (): Promise<{ products: Product[] }> => {
  return apiRequest('/products/admin/all', {
    requiresAuth: true,
  });
};

export const updateProduct = async (
  productId: string,
  data: Partial<Product>
): Promise<{ product: Product }> => {
  return apiRequest(`/products/admin/${productId}`, {
    method: 'PUT',
    body: data,
    requiresAuth: true,
  });
};

export const toggleProductStatus = async (productId: string): Promise<{ product: Product }> => {
  return apiRequest(`/products/admin/${productId}/status`, {
    method: 'PATCH',
    requiresAuth: true,
  });
};

export const toggleProductVisibility = async (productId: string): Promise<{ product: Product }> => {
  return apiRequest(`/products/admin/${productId}/visibility`, {
    method: 'PATCH',
    requiresAuth: true,
  });
};
