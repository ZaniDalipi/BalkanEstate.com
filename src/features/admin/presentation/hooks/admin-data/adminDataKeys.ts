/** The query keys the admin data hooks use: the shared product, user, discount and plan keys. */
import {
  productKeys,
  userKeys,
  discountKeys,
  analyticsKeys,
  promotionPlanKeys,
} from '@/src/shared/query/queryKeys';

export const adminDataKeys = {
  all: ['admin'] as const,
  products: () => productKeys.adminAll(),
  users: (params?: { page?: number; limit?: number; role?: string; search?: string }) =>
    userKeys.adminList(params),
  discountCodes: () => discountKeys.adminList(),
  analytics: () => analyticsKeys.dashboard(),
  promotionPlans: () => promotionPlanKeys.adminList(),
};
