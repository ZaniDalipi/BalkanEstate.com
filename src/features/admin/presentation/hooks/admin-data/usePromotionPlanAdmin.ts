/** Admin › Promotion plans: the plans query and its mutations (some optimistic). */
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getPromotionPlans, createPromotionPlan, updatePromotionPlan, deletePromotionPlan, togglePromotionPlanStatus, seedPromotionPlans, PromotionPlan } from '../../../data/promotionPlanAdminApi';
import { adminDataKeys } from './adminDataKeys';
import { invalidateAllPromotionPlanCaches } from './cacheInvalidation';

/**
 * usePromotionPlans - Fetches and subscribes to promotion plans data (admin view - all plans)
 */
export function usePromotionPlans() {
  return useQuery({
    queryKey: adminDataKeys.promotionPlans(),
    queryFn: async () => {
      const response = await getPromotionPlans();
      return response.plans ?? [];
    },
    staleTime: 2 * 60 * 1000, // 2 minutes - plans rarely change
    gcTime: 10 * 60 * 1000, // 10 minutes
    refetchOnWindowFocus: true,
  });
}

/**
 * useCreatePromotionPlan - Create a new promotion plan
 */
export function useCreatePromotionPlan() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: Omit<PromotionPlan, 'id' | 'createdAt' | 'updatedAt'>) =>
      createPromotionPlan(data),
    onSuccess: (response) => {
      // Add the newly created plan to the cache immediately
      if (response?.plan) {
        queryClient.setQueryData(adminDataKeys.promotionPlans(), (old: PromotionPlan[] | undefined) =>
          old ? [...old, response.plan] : [response.plan]
        );
      }
    },
    onSettled: () => {
      invalidateAllPromotionPlanCaches(queryClient);
    },
  });
}

/**
 * useUpdatePromotionPlan - Update an existing promotion plan
 */
export function useUpdatePromotionPlan() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ planId, data }: { planId: string; data: Partial<PromotionPlan> }) =>
      updatePromotionPlan(planId, data),
    onSuccess: (response, { planId }) => {
      // Update the plan in the cache immediately
      if (response?.plan) {
        queryClient.setQueryData(adminDataKeys.promotionPlans(), (old: PromotionPlan[] | undefined) =>
          old?.map((plan) => plan.id === planId ? response.plan : plan)
        );
      }
    },
    onSettled: () => {
      invalidateAllPromotionPlanCaches(queryClient);
    },
  });
}

/**
 * useDeletePromotionPlan - Delete a promotion plan
 */
export function useDeletePromotionPlan() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (planId: string) => deletePromotionPlan(planId),

    // Optimistic delete
    onMutate: async (planId) => {
      await queryClient.cancelQueries({ queryKey: adminDataKeys.promotionPlans() });
      const previousPlans = queryClient.getQueryData(adminDataKeys.promotionPlans());

      queryClient.setQueryData(adminDataKeys.promotionPlans(), (old: PromotionPlan[] | undefined) =>
        old?.filter((plan) => plan.id !== planId)
      );

      return { previousPlans };
    },

    onError: (_err, _planId, context) => {
      if (context?.previousPlans) {
        queryClient.setQueryData(adminDataKeys.promotionPlans(), context.previousPlans);
      }
    },

    onSettled: () => {
      invalidateAllPromotionPlanCaches(queryClient);
    },
  });
}

/**
 * useTogglePromotionPlanStatus - Toggle promotion plan active/inactive status
 * Includes optimistic update for instant UI feedback
 */
export function useTogglePromotionPlanStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (planId: string) => togglePromotionPlanStatus(planId),

    // Optimistic update for instant feedback
    onMutate: async (planId) => {
      await queryClient.cancelQueries({ queryKey: adminDataKeys.promotionPlans() });
      const previousPlans = queryClient.getQueryData(adminDataKeys.promotionPlans());

      queryClient.setQueryData(adminDataKeys.promotionPlans(), (old: PromotionPlan[] | undefined) =>
        old?.map((plan) =>
          plan.id === planId ? { ...plan, isActive: !plan.isActive } : plan
        )
      );

      return { previousPlans };
    },

    onError: (_err, _planId, context) => {
      if (context?.previousPlans) {
        queryClient.setQueryData(adminDataKeys.promotionPlans(), context.previousPlans);
      }
    },

    onSettled: () => {
      invalidateAllPromotionPlanCaches(queryClient);
    },
  });
}

/**
 * useSeedPromotionPlans - Seed default promotion plans
 */
export function useSeedPromotionPlans() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (options?: { force?: boolean }) => seedPromotionPlans(options),
    onSettled: () => {
      invalidateAllPromotionPlanCaches(queryClient);
    },
  });
}
