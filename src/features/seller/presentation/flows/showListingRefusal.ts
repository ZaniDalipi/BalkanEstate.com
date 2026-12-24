/**
 * Telling the seller why the server refused the listing, with the next step
 * each refusal offers (upgrade, ask for more listings, add a phone, …).
 */
import type { TFunction } from 'i18next';
import type { Property } from '@/src/shared/types/models';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import type { ListingData, Step } from '../../domain/listingForm';
import type { FieldErrors } from '../../domain/listingValidation';
import {
    fieldFailuresOf, monthlyLimitCounts, refusalMessage, type ListingRefusal,
} from '../../domain/listingSubmitRules';

type AlertAction = { label: string; onClick: () => void; variant: 'primary' | 'secondary' };
type Alert = (title: string, message: string, actions?: AlertAction[]) => void;

export interface RefusalContext {
    alerts: { showError: Alert; showWarning: Alert; showInfo: Alert; closeAlert: () => void };
    dispatch: (action: { type: 'SET_PENDING_PROPERTY'; payload: Property | null } | { type: 'TOGGLE_LISTING_LIMIT_WARNING'; payload: boolean }) => void;
    t: TFunction;
    listingData: ListingData;
    selectedRole: string;
    setFieldErrors: (update: (prev: FieldErrors) => FieldErrors) => void;
    setPendingPropertyData: (property: Property | null) => void;
    setStep: (step: Step) => void;
    focusFirstError: (errors: FieldErrors) => void;
}

const REQUEST_MORE_MAIL = {
    to: 'support@balkanestateai.com',
    subject: 'Request for Additional Monthly Listings',
    body: 'Hello,\n\nI have reached my monthly listing limit and would like to request additional listings.\n\nPlease let me know about the cost and process.\n\nThank you.',
};

const toAccount = () => navigate(paths.account());
const nothing = () => {};

export const showListingRefusal = (error: unknown, c: RefusalContext) => {
    const err = (error ?? {}) as ListingRefusal;
    const { alerts, dispatch, t } = c;
    const failures = fieldFailuresOf(err);
    // A rejected auction or open house date: say so next to its section too.
    if (failures.some(f => f.field === 'auction')) {
        c.setFieldErrors(prev => ({ ...prev, auction: t('property:listingEvents.errors.auctionServer', "The auction details can't be saved as they are. Check them and publish again.") }));
    }
    if (failures.some(f => f.field === 'openHouses')) {
        c.setFieldErrors(prev => ({ ...prev, openHouses: t('property:openHouse.errors.checkDates', "One of the open house dates can't be used. Change or remove it, then publish again.") }));
    }
    const message = refusalMessage(err, failures, 'Failed to submit listing.');
    const close = { label: t('common:actions.close'), onClick: nothing, variant: 'secondary' as const };

    switch (err.code) {
        case 'MONTHLY_LISTING_LIMIT_REACHED': {
            const counts = monthlyLimitCounts(err);
            alerts.showWarning(
                t('seller:errors.monthlyLimitReached', 'Monthly Listing Limit Reached'),
                counts
                    ? t('seller:errors.monthlyLimitMessageWithCount', 'You\'ve used {{used}} of {{limit}} listings this month. Resets at the start of next month.', counts)
                    : t('seller:errors.monthlyLimitMessage', 'You\'ve used all your listings this month. Resets at the start of next month.'),
                [
                    {
                        label: t('seller:actions.requestMoreListings', 'Request More Listings'),
                        onClick: () => {
                            const { to, subject, body } = REQUEST_MORE_MAIL;
                            window.location.href = `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
                        },
                        variant: 'primary',
                    },
                    { label: t('seller:actions.viewMyListings', 'View My Listings'), onClick: () => { alerts.closeAlert(); toAccount(); }, variant: 'secondary' },
                ],
            );
            return;
        }
        case 'FREE_LISTING_LIMIT_REACHED':
        case 'LISTING_LIMIT_REACHED': {
            // Kept aside so the seller can publish it once they upgrade.
            const kept = {
                title: c.listingData.title,
                price: c.listingData.price,
                description: c.listingData.description,
                propertyType: c.listingData.propertyType,
                createdAsRole: c.selectedRole,
            } as unknown as Property;
            dispatch({ type: 'SET_PENDING_PROPERTY', payload: kept });
            c.setPendingPropertyData(kept);
            alerts.showWarning(
                t('seller:errors.freeListingLimitReached', 'Free Listing Limit Reached'),
                t('seller:errors.freeListingLimitMessage', 'You have reached your free tier limit. Play a game to win a discount on Pro subscription, or save your listing as a draft!'),
                [
                    { label: t('seller:actions.playForDiscount', 'Play for Discount'), onClick: () => dispatch({ type: 'TOGGLE_LISTING_LIMIT_WARNING', payload: true }), variant: 'primary' },
                    {
                        label: t('seller:actions.saveDraft', 'Save as Draft'),
                        onClick: () => alerts.showInfo(
                            t('seller:draft.savedTitle', 'Draft Saved'),
                            t('seller:draft.savedMessage', 'Your listing has been saved. You can continue editing it later from your account.'),
                            [{ label: t('common:actions.ok', 'OK'), onClick: nothing, variant: 'primary' }],
                        ),
                        variant: 'secondary',
                    },
                ],
            );
            return;
        }
        case 'PRO_LISTING_LIMIT_REACHED':
            alerts.showError(t('seller:errors.proListingLimitReached'), message, [
                { label: t('seller:actions.viewMyListings'), onClick: toAccount, variant: 'primary' },
                close,
            ]);
            return;
        case 'AGENT_PRO_REQUIRED':
            alerts.showWarning(t('seller:errors.proSubscriptionRequired'), t('seller:errors.agentProRequiredMessage'), [
                { label: t('seller:actions.subscribeToPro'), onClick: () => dispatch({ type: 'TOGGLE_LISTING_LIMIT_WARNING', payload: true }), variant: 'primary' },
                { label: t('common:actions.cancel'), onClick: nothing, variant: 'secondary' },
            ]);
            return;
        case 'PHONE_REQUIRED':
            alerts.showError(
                t('seller:errors.phoneRequired', 'Phone number required'),
                t('seller:errors.phoneRequiredMessage', 'Please add a mobile phone number in your Profile Settings before creating a listing.'),
                [{ label: t('account:tabs.profileSettings', 'Profile Settings'), onClick: toAccount, variant: 'primary' }, close],
            );
            return;
        case 'IMAGES_REQUIRED': {
            // A listing without photos: highlight the upload field.
            const imagesMessage = t('newListing:validation.imagesRequired', 'Please upload at least one image.');
            c.setFieldErrors(prev => ({ ...prev, images: imagesMessage }));
            c.setStep('form');
            alerts.showError(t('validation:imagesRequired'), imagesMessage);
            c.focusFirstError({ images: imagesMessage });
            return;
        }
        case 'BUYER_CANNOT_CREATE_LISTING':
            alerts.showInfo(t('seller:errors.switchRoleRequired'), t('seller:errors.buyerCannotCreateListing'), [
                { label: t('seller:actions.switchRole'), onClick: toAccount, variant: 'primary' },
                close,
            ]);
            return;
        default:
            alerts.showError(t('newListing:errors.failedToSubmit'), message, [
                { label: t('common:actions.tryAgain'), onClick: nothing, variant: 'primary' },
                close,
            ]);
    }
};
