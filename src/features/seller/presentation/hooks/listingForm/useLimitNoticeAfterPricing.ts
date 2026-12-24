/**
 * A listing held back by the allowance waits while the pricing dialog is open.
 * Closing the dialog without upgrading says why it was not published.
 */
import { useEffect, useRef } from 'react';
import type { TFunction } from 'i18next';
import type { Property, User } from '@/src/shared/types/models';
import { PLAN_LISTING_LIMITS } from '@/shared/utils/subscriptionHelpers';
import type { SubscriptionPlan } from '@/shared/types/user.types';

interface Options {
    isPricingModalOpen: boolean;
    pendingProperty: Property | null;
    currentUser: User | null;
    clearPending: () => void;
    showError: (title: string, message: string) => void;
    t: TFunction;
}

export const useLimitNoticeAfterPricing = ({ isPricingModalOpen, pendingProperty, currentUser, clearPending, showError, t }: Options) => {
    const wasOpen = useRef(isPricingModalOpen);
    const subscription = currentUser?.subscription;
    useEffect(() => {
        if (wasOpen.current && !isPricingModalOpen && pendingProperty) {
            const productId = subscription?.productId as SubscriptionPlan | undefined;
            const limit = subscription?.listingsLimit || (productId && PLAN_LISTING_LIMITS[productId]) || 3;
            const tierName = subscription?.tier === 'pro' ? 'Pro' : 'Free';
            showError(t('seller:errors.listingLimitReached'), t('seller:errors.listingLimitMessage', { tierName, limit }));
            clearPending();
        }
        wasOpen.current = isPricingModalOpen;
    }, [isPricingModalOpen, pendingProperty, subscription, clearPending, showError, t]);
};
