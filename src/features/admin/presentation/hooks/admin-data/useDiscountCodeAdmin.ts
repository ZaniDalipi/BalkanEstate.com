/** Admin › Discount codes: the list query and its mutations (some optimistic). */
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getDiscountCodes, createDiscountCode, createFullDiscountCode, deleteDiscountCode, deactivateDiscountCode, markDiscountCodeSent, generateBulkDiscountCodes, CreateDiscountCodeData, BulkDiscountCodeData } from '../../../data/discountCodeApi';
import type { DiscountCode } from '../../../domain/discountCode';

import { adminDataKeys } from './adminDataKeys';
import { invalidateAllDiscountCaches } from './cacheInvalidation';

/** The cached discount-code list, as `getDiscountCodes` answers it. */
type CodeList = { discountCodes?: DiscountCode[] };

export function useDiscountCodes() {
  return useQuery({
    queryKey: adminDataKeys.discountCodes(),
    queryFn: getDiscountCodes,
    staleTime: 30 * 1000,
    refetchOnWindowFocus: true,
  });
}

export function useCreateDiscountCode() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: { code: string; discountPercent: number; maxUses?: number; expiresAt?: string }) =>
      createDiscountCode(data),
    // Invalidate ALL discount caches - affects payment validation
    onSettled: () => {
      invalidateAllDiscountCaches(queryClient);
    },
  });
}

export function useDeleteDiscountCode() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (codeId: string) => deleteDiscountCode(codeId),

    // Optimistic delete
    onMutate: async (codeId) => {
      await queryClient.cancelQueries({ queryKey: adminDataKeys.discountCodes() });
      const previousCodes = queryClient.getQueryData(adminDataKeys.discountCodes());

      queryClient.setQueryData(adminDataKeys.discountCodes(), (old: CodeList | undefined) =>
        old && { ...old, discountCodes: old.discountCodes?.filter((c) => c.id !== codeId) });

      return { previousCodes };
    },

    onError: (_err, _variables, context) => {
      if (context?.previousCodes) {
        queryClient.setQueryData(adminDataKeys.discountCodes(), context.previousCodes);
      }
    },

    // Invalidate ALL discount caches - affects payment validation
    onSettled: () => {
      invalidateAllDiscountCaches(queryClient);
    },
  });
}

/**
 * useDeactivateDiscountCode - Deactivate a discount code
 */
export function useDeactivateDiscountCode() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (codeId: string) => deactivateDiscountCode(codeId),
    onSettled: () => {
      invalidateAllDiscountCaches(queryClient);
    },
  });
}

/**
 * useMarkDiscountCodeSent - Mark a discount code as sent (or not sent) to a recipient
 */
export function useMarkDiscountCodeSent() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ codeId, sent }: { codeId: string; sent: boolean }) => markDiscountCodeSent(codeId, sent),

    // Optimistic update so the checkbox responds instantly
    onMutate: async ({ codeId, sent }) => {
      await queryClient.cancelQueries({ queryKey: adminDataKeys.discountCodes() });
      const previousCodes = queryClient.getQueryData(adminDataKeys.discountCodes());

      queryClient.setQueryData(adminDataKeys.discountCodes(), (old: CodeList | undefined) => ({
        ...old,
        discountCodes: old?.discountCodes?.map((c) =>
          c.id === codeId ? { ...c, isSent: sent, sentAt: sent ? new Date().toISOString() : undefined } : c
        ),
      }));

      return { previousCodes };
    },

    onError: (_err, _variables, context) => {
      if (context?.previousCodes) {
        queryClient.setQueryData(adminDataKeys.discountCodes(), context.previousCodes);
      }
    },

    onSettled: () => {
      invalidateAllDiscountCaches(queryClient);
    },
  });
}

/**
 * useCreateFullDiscountCode - Create a discount code with all fields
 */
export function useCreateFullDiscountCode() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateDiscountCodeData) => createFullDiscountCode(data),
    onSettled: () => {
      invalidateAllDiscountCaches(queryClient);
    },
  });
}

/**
 * useBulkGenerateDiscountCodes - Generate multiple discount codes at once
 */
export function useBulkGenerateDiscountCodes() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: BulkDiscountCodeData) => generateBulkDiscountCodes(data),
    onSettled: () => {
      invalidateAllDiscountCaches(queryClient);
    },
  });
}
