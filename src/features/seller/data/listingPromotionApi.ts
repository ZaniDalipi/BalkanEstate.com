/**
 * Promoting a listing that was just created. Kept apart from the promotions
 * feature's `purchasePromotion`, which also asks for an encrypted response:
 * this is the request the create-listing flow has always sent.
 */
import { apiRequest } from '@/src/infrastructure/api';

export interface ListingPromotion {
    tier: string;
    duration: number;
    hasUrgent: boolean;
    couponCode?: string;
}

export const promoteNewListing = (propertyId: string, promotion: ListingPromotion) =>
    apiRequest('/promotions', {
        method: 'POST',
        body: {
            propertyId,
            promotionTier: promotion.tier,
            duration: promotion.duration,
            hasUrgentBadge: promotion.hasUrgent,
            couponCode: promotion.couponCode,
        },
        requiresAuth: true,
    });
