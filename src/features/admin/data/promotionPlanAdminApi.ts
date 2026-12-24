/** Admin › Promotion plans. */
import { apiRequest } from '@/src/infrastructure/api';

export interface PromotionPlan {
  id: string;
  category: 'listing' | 'agency';
  tier: string;
  name: string;
  description?: string;
  icon?: string;
  pricing: {
    duration7?: number;
    duration14?: number;
    duration28?: number;
    duration30?: number;
    duration90?: number;
    fixedPrice?: number;
    fixedDuration?: string;
  };
  features: string[];
  visibilityMultiplier?: string;
  displayOrder: number;
  badge?: string;
  badgeColor?: string;
  highlighted: boolean;
  isAddOn: boolean;
  cardStyle?: {
    gradientFrom?: string;
    gradientTo?: string;
    borderColor?: string;
    iconBgColor?: string;
    priceColor?: string;
  };
  // Special Offer fields
  isSpecialOffer?: boolean;
  availableFrom?: string;
  availableTo?: string;
  originalPriceMultiplier?: number;
  offerLabel?: string;

  isActive: boolean;
  isVisible: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export const getPromotionPlans = async (): Promise<{ plans: PromotionPlan[] }> => {
  return apiRequest('/promotion-plans/admin', {
    requiresAuth: true,
  });
};

export const createPromotionPlan = async (
  data: Omit<PromotionPlan, 'id' | 'createdAt' | 'updatedAt'>
): Promise<{ plan: PromotionPlan }> => {
  return apiRequest('/promotion-plans', {
    method: 'POST',
    body: data,
    requiresAuth: true,
  });
};

export const updatePromotionPlan = async (
  planId: string,
  data: Partial<PromotionPlan>
): Promise<{ plan: PromotionPlan }> => {
  // Strip id and any nested subdocument ids before sending to backend
  const { id: _stripId, ...cleanData } = data as Partial<PromotionPlan> & { id?: string };
  return apiRequest(`/promotion-plans/${planId}`, {
    method: 'PUT',
    body: cleanData,
    requiresAuth: true,
  });
};

export const deletePromotionPlan = async (planId: string): Promise<{ message: string }> => {
  return apiRequest(`/promotion-plans/${planId}`, {
    method: 'DELETE',
    requiresAuth: true,
  });
};

export const togglePromotionPlanStatus = async (planId: string): Promise<{ plan: PromotionPlan }> => {
  return apiRequest(`/promotion-plans/${planId}/toggle-status`, {
    method: 'POST',
    requiresAuth: true,
  });
};

export const seedPromotionPlans = async (options?: { force?: boolean }): Promise<{ message: string; count?: number }> => {
  const queryParams = options?.force ? '?force=true' : '';
  return apiRequest(`/promotion-plans/seed${queryParams}`, {
    method: 'POST',
    requiresAuth: true,
  });
};
