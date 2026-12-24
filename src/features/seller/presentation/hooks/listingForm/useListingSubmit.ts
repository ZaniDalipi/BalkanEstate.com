/**
 * Sending the listing: checks, uploads, distances, the allowance, then create
 * or update. A new listing the seller wants to promote waits on the payment
 * step instead of being created here.
 */
import { useRef, useState } from 'react';
import type { TFunction } from 'i18next';
import { Property, UserRole, type User } from '@/src/shared/types/models';
import type { ListingAuction } from '@/src/shared/types/property.types';
import { draftAuction, type AuctionError, type AuctionFormValues } from '@/src/features/auctions';
import type { FloorPlanDraft, ImageData, Step } from '../../../domain/listingForm';
import { buildListingPayload } from '../../../domain/listingPayload';
import { listingLimitReached } from '../../../domain/listingSubmitRules';
import { listingDistances, uploadListingFloorplans, uploadListingPhotos } from '../../flows/listingMedia';
import { showListingRefusal, type RefusalContext } from '../../flows/showListingRefusal';
import { dialogActions } from '@/src/app/store/dialogsStore';

type Notify = (title: string, message: string) => void;

export interface ListingSubmitOptions<OpenHouse> extends Omit<RefusalContext, 'alerts' | 'setStep'> {
    alerts: RefusalContext['alerts'];
    currentUser: User | null;
    propertyToEdit: Property | null;
    images: ImageData[];
    floorplans: FloorPlanDraft[];
    defaultFloorLabel: (n: number) => string;
    selectedCountry: string;
    selectedCity: string;
    selectedRole: UserRole;
    openHouseDrafts: OpenHouse[];
    auctionForm: AuctionFormValues | null;
    setAuctionError: (error: AuctionError | null) => void;
    wantToPromote: boolean;
    runValidation: () => boolean;
    setStep: (step: Step) => void;
    onSaved: () => void;
    createNow: (property: Property) => Promise<void>;
    updateListing: (property: Property) => Promise<unknown>;
    openAuth: () => void;
    t: TFunction;
}

/** The auction to send: set, removed (null) or left alone (undefined); false when the form is wrong. */
const auctionToSend = (
    form: AuctionFormValues | null,
    before: Property | null,
    onError: (error: AuctionError) => void,
): ListingAuction | null | undefined | false => {
    if (form) {
        const checked = draftAuction(form, new Date(), before?.auction?.startsAt);
        if (checked.ok === false) {
            onError(checked.error);
            return false;
        }
        return checked.value;
    }
    return before?.auction ? null : undefined; // switched off: remove it
};

export const useListingSubmit = <OpenHouse>(o: ListingSubmitOptions<OpenHouse>) => {
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [isUploading, setIsUploading] = useState(false);
    // One send at a time: the lock is a ref so a double click lands on it
    // before React has re-rendered the button as disabled.
    const submitLockRef = useRef(false);

    const fail = (notify: Notify, title: string, message: string) => {
        notify(title, message);
        setIsSubmitting(false);
    };

    const submitListing = async () => {
        const { t, currentUser, propertyToEdit, listingData, alerts } = o;
        if (!currentUser) {
            alerts.showError(t('common:errors.authRequired'), t('newListing:errors.mustBeLoggedIn'));
            o.openAuth();
            return;
        }
        setIsSubmitting(true);
        // Everything is checked at once so all missing fields turn red together.
        if (!o.runValidation()) {
            setIsSubmitting(false);
            return;
        }
        if (listingData.lat === 0 || listingData.lng === 0) {
            fail(alerts.showError, t('validation:locationRequired'), t('newListing:validation.selectValidCity'));
            return;
        }
        // Optional auction: checked here so the reason shows next to its field.
        const auction = auctionToSend(o.auctionForm, propertyToEdit, error => {
            o.setAuctionError(error);
            alerts.showError(t('property:listingEvents.auctionCheckTitle', 'Check the auction details'), t(error.key, error.defaultValue));
        });
        if (auction === false) {
            setIsSubmitting(false);
            return;
        }

        try {
            const photos = await uploadListingPhotos(listingData, o.images, {
                start: () => { setIsUploading(true); setUploadProgress(0); },
                done: () => { setUploadProgress(100); setIsUploading(false); },
            });
            if (photos.ok === false) {
                fail(alerts.showError, t('newListing:errors.uploadFailed'), t('newListing:errors.uploadFailedMessage', { error: photos.message || t('common:errors.unknown') }));
                return;
            }
            const plans = await uploadListingFloorplans(o.floorplans, o.defaultFloorLabel);
            if (plans.ok === false) {
                fail(alerts.showError, t('newListing:errors.uploadFailed'), t('newListing:floorplan.uploadFailedMessage', 'Failed to upload floor plan: {{error}}', { error: plans.message ?? t('common:errors.unknown') }));
                return;
            }

            // The address from the map search; city and country are not repeated in it.
            const place = { address: listingData.streetAddress.trim(), city: o.selectedCity, country: o.selectedCountry, lat: listingData.lat, lng: listingData.lng };
            const distances = await listingDistances(propertyToEdit, place);

            const property = buildListingPayload({
                listingData, imageUrls: photos.imageUrls, floorplans: plans.levels, distances,
                selectedCountry: o.selectedCountry, selectedCity: o.selectedCity, selectedRole: o.selectedRole,
                seller: currentUser, propertyToEdit, openHouses: o.openHouseDrafts, auction, now: Date.now(),
            });

            if (!currentUser.phone || currentUser.phone.trim() === '') {
                fail(
                    alerts.showError,
                    t('seller:errors.phoneRequired', 'Phone number required'),
                    t('seller:errors.phoneRequiredMessage', 'Please add a mobile phone number in your Profile Settings before creating a listing.'),
                );
                return;
            }
            // The allowance is checked here too, before the server says no.
            if (!propertyToEdit && listingLimitReached(currentUser, new Date())) {
                dialogActions.setPendingProperty(property);
                dialogActions.setListingLimitWarning(true);
                setIsSubmitting(false);
                return;
            }

            if (propertyToEdit) {
                await o.updateListing(property);
                o.setStep('success');
                o.onSaved();
            } else if (o.wantToPromote) {
                // Created only once the promotion is paid for (or skipped).
                o.setPendingPropertyData(property);
                o.setStep('payment');
            } else {
                await o.createNow(property);
            }
        } catch (err) {
            showListingRefusal(err, o);
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (submitLockRef.current) return;
        submitLockRef.current = true;
        try {
            await submitListing();
        } finally {
            submitLockRef.current = false;
        }
    };

    return { handleSubmit, isSubmitting, setIsSubmitting, isUploading, uploadProgress, submitLockRef };
};
