/**
 * A new listing the seller chose to promote waits on the payment step. Once
 * paid it is created and the promotion bought; it can also go out without.
 */
import type { TFunction } from 'i18next';
import type { Property } from '@/src/shared/types/models';
import { promoteNewListing, type ListingPromotion } from '../../../data/listingPromotionApi';
import type { Step } from '../../../domain/listingForm';

interface Options {
    pendingPropertyData: Property | null;
    setPendingPropertyData: (property: Property | null) => void;
    signedIn: boolean;
    /** Creates the listing and does what follows a create; returns it. */
    create: (property: Property) => Promise<Property>;
    setIsSubmitting: (busy: boolean) => void;
    setStep: (step: Step) => void;
    onSaved: () => void;
    showError: (title: string, message: string) => void;
    t: TFunction;
}

export const usePromotionPayment = (o: Options) => {
    const publishPending = async (promotion: ListingPromotion | null) => {
        if (!o.pendingPropertyData || !o.signedIn) return;
        try {
            o.setIsSubmitting(true);
            const created = await o.create(o.pendingPropertyData);
            if (promotion) await promoteNewListing(created.id, promotion);
            o.setPendingPropertyData(null);
            o.setStep('success');
            o.onSaved();
        } catch {
            o.showError(o.t('newListing:errors.failedToCreate'), o.t('newListing:errors.failedToCreateMessage'));
            o.setStep('form');
        } finally {
            o.setIsSubmitting(false);
        }
    };

    return {
        handlePromotionPaymentSuccess: (promotion: ListingPromotion) => publishPending(promotion),
        handlePostWithoutPromotion: () => publishPending(null),
    };
};
