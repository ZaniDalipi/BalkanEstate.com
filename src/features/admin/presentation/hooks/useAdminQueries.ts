/**
 * Admin React Query Hooks
 * Following architecture guidelines: Use TanStack Query for ALL server state
 * Provides real-time data fetching with automatic caching and refetching
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/src/infrastructure/api';
import {
  updateUser,
  updateUserRole,
  deleteUser,
  updateProduct,
  toggleProductStatus,
  toggleProductVisibility,
  updatePromotionPlan,
  deletePromotionPlan,
  togglePromotionPlanStatus,
  seedPromotionPlans,
  createFullDiscountCode,
  deleteDiscountCode,
  deactivateDiscountCode,
  type Product,
  type PromotionPlan,
  type UserUpdateData,
  type CreateDiscountCodeData,
} from '../../data/adminApi';

import { adminKeys } from '../../data/adminKeys';

export { adminKeys };

export function useUpdateUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ userId, data }: { userId: string; data: UserUpdateData }) =>
      updateUser(userId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminKeys.users() });
      queryClient.invalidateQueries({ queryKey: ['auth'] });
      queryClient.invalidateQueries({ queryKey: ['agents'] });
    },
  });
}

export function useUpdateUserRole() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ userId, role }: { userId: string; role: string }) =>
      updateUserRole(userId, role),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminKeys.users() });
      queryClient.invalidateQueries({ queryKey: ['auth'] });
      queryClient.invalidateQueries({ queryKey: ['agents'] });
    },
  });
}

export function useDeleteUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (userId: string) => deleteUser(userId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminKeys.users() });
      queryClient.invalidateQueries({ queryKey: ['agents'] });
      queryClient.invalidateQueries({ queryKey: adminKeys.dashboardStats() });
    },
  });
}

export function useUpdateProduct() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ productId, data }: { productId: string; data: Partial<Product> }) =>
      updateProduct(productId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminKeys.products() });
      // Also invalidate public products cache (for pricing page)
      queryClient.invalidateQueries({ queryKey: ['products'] });
    },
  });
}

export function useToggleProductStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (productId: string) => toggleProductStatus(productId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminKeys.products() });
      queryClient.invalidateQueries({ queryKey: ['products'] });
    },
  });
}

export function useToggleProductVisibility() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (productId: string) => toggleProductVisibility(productId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminKeys.products() });
      queryClient.invalidateQueries({ queryKey: ['products'] });
    },
  });
}

export function useUpdatePromotionPlan() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ planId, data }: { planId: string; data: Partial<PromotionPlan> }) =>
      updatePromotionPlan(planId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminKeys.promotionPlans() });
      queryClient.invalidateQueries({ queryKey: ['promotionPlans'] });
    },
  });
}

export function useDeletePromotionPlan() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (planId: string) => deletePromotionPlan(planId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminKeys.promotionPlans() });
      queryClient.invalidateQueries({ queryKey: ['promotionPlans'] });
    },
  });
}

export function useTogglePromotionPlanStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (planId: string) => togglePromotionPlanStatus(planId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminKeys.promotionPlans() });
      queryClient.invalidateQueries({ queryKey: ['promotionPlans'] });
    },
  });
}

export function useSeedPromotionPlans() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (options?: { force?: boolean }) => seedPromotionPlans(options),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminKeys.promotionPlans() });
      queryClient.invalidateQueries({ queryKey: ['promotionPlans'] });
    },
  });
}

export function useCreateDiscountCode() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateDiscountCodeData) => createFullDiscountCode(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminKeys.discountCodes() });
    },
  });
}

export function useDeleteDiscountCode() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (codeId: string) => deleteDiscountCode(codeId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminKeys.discountCodes() });
    },
  });
}

export function useDeactivateDiscountCode() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (codeId: string) => deactivateDiscountCode(codeId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminKeys.discountCodes() });
    },
  });
}

// ============================================================================
// ANALYTICS & ACTIVITY HOOKS
// ============================================================================

export function useActivityLog(filters?: { limit?: number; offset?: number }) {
  return useQuery({
    queryKey: adminKeys.activityLog(filters),
    queryFn: async () => {
      const params = new URLSearchParams();
      if (filters?.limit) params.append('limit', String(filters.limit));
      if (filters?.offset) params.append('offset', String(filters.offset));
      return apiRequest(`/analytics/activity-log?${params.toString()}`, { requiresAuth: true });
    },
    staleTime: 30 * 1000, // 30 seconds
    gcTime: 5 * 60 * 1000, // 5 minutes
    refetchOnWindowFocus: true,
    refetchInterval: 60 * 1000, // Poll every 60 seconds
  });
}
