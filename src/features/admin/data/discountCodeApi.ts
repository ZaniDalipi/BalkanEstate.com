/** Admin › Discount codes. */
import { apiRequest } from '@/src/infrastructure/api';
import type { DiscountCode } from '../domain/discountCode';

export const getDiscountCodes = async (): Promise<{ discountCodes?: DiscountCode[] }> => {
  return apiRequest('/admin/discount-codes', {
    requiresAuth: true,
  });
};

export const createDiscountCode = async (data: {
  code: string;
  discountPercent: number;
  maxUses?: number;
  expiresAt?: string;
}): Promise<unknown> => {
  return apiRequest('/admin/discount-codes', {
    method: 'POST',
    body: data,
    requiresAuth: true,
  });
};

export const deleteDiscountCode = async (codeId: string): Promise<unknown> => {
  return apiRequest(`/admin/discount-codes/${codeId}`, {
    method: 'DELETE',
    requiresAuth: true,
  });
};

export const deactivateDiscountCode = async (codeId: string): Promise<unknown> => {
  return apiRequest(`/admin/discount-codes/${codeId}/deactivate`, {
    method: 'PATCH',
    requiresAuth: true,
  });
};

export const markDiscountCodeSent = async (codeId: string, sent: boolean): Promise<unknown> => {
  return apiRequest(`/admin/discount-codes/${codeId}/mark-sent`, {
    method: 'PATCH',
    body: { sent },
    requiresAuth: true,
  });
};

export interface CreateDiscountCodeData {
  code: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  validFrom?: string;
  validUntil: string;
  usageLimit: number;
  description?: string;
  applicablePlans?: string[];
  minimumPurchaseAmount?: number;
  source?: string;
}

export const createFullDiscountCode = async (data: CreateDiscountCodeData): Promise<unknown> => {
  return apiRequest('/admin/discount-codes', {
    method: 'POST',
    body: data,
    requiresAuth: true,
  });
};

export interface BulkDiscountCodeData {
  count: number;
  prefix: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  validFrom?: string;
  validUntil: string;
  usageLimit: number;
}

export const generateBulkDiscountCodes = async (data: BulkDiscountCodeData): Promise<{ codes?: DiscountCode[] }> => {
  return apiRequest('/admin/discount-codes/generate', {
    method: 'POST',
    body: data,
    requiresAuth: true,
  });
};
