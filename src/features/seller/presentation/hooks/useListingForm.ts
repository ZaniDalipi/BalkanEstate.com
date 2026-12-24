/**
 * The create/edit listing form: its state and handlers, put together from the
 * hooks in ./listingForm (photos, floor plans, place, draft, AI, validation,
 * sending, promotion).
 */
import { useCallback, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Property, UserRole } from '@/src/shared/types/models';
import type { PropertyType } from '@/shared/types/property.types';
import { useAppContext } from '@/src/app/providers/AppContext';
import { useAlert } from '@/src/app/providers/AlertContext';
import type { OpenHouseDraft } from '@/src/features/open-houses';
import { auctionToForm, type AuctionError, type AuctionFormValues } from '@/src/features/auctions';
import { draftKey, fromStoredFloorplan, fromStoredImage, type ListingDraft } from '../../data/listingDraftStorage';
import { initialListingData, type ListingData, type Mode, type Step } from '../../domain/listingForm';
import { buildPreviewProperty } from '../../domain/listingPayload';
import { scrollPageToTop } from '../dom/scrollPageToTop';
import { useListingImages } from './listingForm/useListingImages';
import { useFloorPlans } from './listingForm/useFloorPlans';
import { useListingLocation } from './listingForm/useListingLocation';
import { useListingSeed } from './listingForm/useListingSeed';
import { useListingDraftAutosave } from './listingForm/useListingDraftAutosave';
import { useAiDescription } from './listingForm/useAiDescription';
import { focusFirstError, useListingValidation } from './listingForm/useListingValidation';
import { useListingSubmit } from './listingForm/useListingSubmit';
import { usePromotionPayment } from './listingForm/usePromotionPayment';
import { useListingStepEffects } from './listingForm/useListingStepEffects';
import { useLimitNoticeAfterPricing } from './listingForm/useLimitNoticeAfterPricing';
import { useListingFieldHandlers } from './listingForm/useListingFieldHandlers';
import { dialogActions, useDialogs } from '@/src/app/store/dialogsStore';

/**
 * Values to start a *new* listing from, instead of an empty form — e.g. a
 * listing fetched from the owner's external feed. The form behaves exactly as
 * for any new listing (validation, limit checks, create); `onCreated` runs
 * once the listing exists.
 */
export interface ListingPrefill {
    property: Property;
    onCreated: (created: Property) => Promise<void> | void;
    /** Where the success screen sends the seller (default: their account). */
    redirectTo?: string;
}

/** Buyers post as private sellers; a seller posts as the role they have on. */
const initialRole = (user: { activeRole?: string; role?: string } | null): UserRole => {
    const role = user?.activeRole || user?.role;
    if (role === UserRole.BUYER) return UserRole.PRIVATE_SELLER;
    return (role as UserRole) || UserRole.PRIVATE_SELLER;
};

export const useListingForm = (
    propertyToEdit: Property | null,
    prefill?: ListingPrefill | null,
    initialListingType: 'sale' | 'rent' = 'sale',
) => {
    const { t } = useTranslation(['newListing', 'seller', 'common', 'validation']);
    const { state, updateUser, createListing, updateListing } = useAppContext();
    const { currentUser, isAuthenticating, isLoadingUserData } = state;
    const isPricingModalOpen = useDialogs((d) => d.isPricingModalOpen);
    const pendingProperty = useDialogs((d) => d.pendingProperty);
    const alerts = useAlert();
    const { showError, showWarning } = alerts;

    const [mode, setMode] = useState<Mode>('manual');
    const [step, setStep] = useState<Step>('init');
    const [listingData, setListingData] = useState<ListingData>({
        ...initialListingData,
        listingType: propertyToEdit?.listingType || initialListingType,
    });
    const [openHouseDrafts, setOpenHouseDrafts] = useState<OpenHouseDraft[]>([]);
    const [language, setLanguage] = useState('English');
    const [aiPropertyType, setAiPropertyType] = useState<PropertyType>('house');
    const [wantToPromote, setWantToPromote] = useState(false);
    const [pendingPropertyData, setPendingPropertyData] = useState<Property | null>(null);
    const [selectedRole, setSelectedRole] = useState<UserRole>(() => initialRole(currentUser));
    // Form container, for scrolling
    const formContainerRef = useRef<HTMLDivElement>(null);

    const photos = useListingImages({ listingData, setListingData, showWarning, showError, t });
    const { images, setImages } = photos;
    const plans = useFloorPlans({ remapSpots: photos.remapSpots, setIsCompressing: photos.setIsCompressing, showError, showWarning, t });
    const { floorplans, setFloorplans } = plans;
    const place = useListingLocation(listingData.streetAddress, setListingData);
    const { selectedCountry, selectedCity } = place;
    const validation = useListingValidation({
        listingData, imageCount: images.length, selectedCountry, selectedCity, setStep, showError, t,
    });
    const { setFieldErrors } = validation;

    // Optional auction — null unless the seller switches it on (or the listing has one).
    const [auctionForm, setAuctionFormState] = useState<AuctionFormValues | null>(() => auctionToForm(propertyToEdit?.auction));
    const [auctionError, setAuctionError] = useState<AuctionError | null>(null);
    const setAuctionForm = useCallback((next: AuctionFormValues | null) => {
        setAuctionFormState(next);
        setAuctionError(null);
        // A server complaint about the old values no longer applies.
        setFieldErrors(prev => (prev.auction ? { ...prev, auction: '' } : prev));
    }, [setFieldErrors]);

    const scheduleDashboardRedirect = useListingStepEffects(step, prefill?.redirectTo);
    const clearPending = useCallback(() => dialogActions.setPendingProperty(null), []);
    useLimitNoticeAfterPricing({ isPricingModalOpen, pendingProperty, currentUser, clearPending, showError, t });

    const seed = propertyToEdit ?? prefill?.property ?? null;
    useListingSeed(seed, {
        setMode, setStep, setListingData, restorePlace: place.restorePlace,
        setImages, setFloorplans, defaultFloorLabel: plans.defaultLabel,
    });

    // A new listing (not an edit or an imported prefill) is kept on this device.
    const draftStorageKey = !propertyToEdit && !prefill && currentUser?.id ? draftKey(currentUser.id, initialListingType) : null;
    const draft = useListingDraftAutosave({
        storageKey: draftStorageKey,
        snapshot: { listingData, images, floorplans, selectedCountry, selectedCity, selectedRole, mode, step },
        onRestore: (saved: ListingDraft) => {
            setListingData({ ...initialListingData, ...saved.listingData });
            setImages(saved.images.map(fromStoredImage));
            setFloorplans(saved.floorplans.map(fromStoredFloorplan));
            place.restorePlace(saved.selectedCountry || '', saved.selectedCity || '');
            if (saved.selectedRole) setSelectedRole(saved.selectedRole as UserRole);
            setMode(saved.mode || 'manual');
            setStep(saved.step === 'init' ? 'init' : 'form');
        },
    });

    /** Throw away the restored draft and start with an empty form */
    const { forgetDraft } = draft;
    const { clearPlace } = place;
    const discardDraft = useCallback(() => {
        forgetDraft();
        setListingData({ ...initialListingData, listingType: initialListingType as ListingData['listingType'] });
        setImages([]);
        setFloorplans([]);
        clearPlace();
        setFieldErrors({});
        setMode('manual');
        setStep('init');
    }, [forgetDraft, clearPlace, initialListingType, setImages, setFloorplans, setFieldErrors]);

    /** Tell the prefill's owner the listing now exists. Its failure must not undo the create. */
    const notifyCreated = useCallback(async (created: Property) => {
        if (!prefill) return;
        try {
            await prefill.onCreated(created);
        } catch (err) {
            showWarning(t('common:errors.generic', 'Something went wrong'), (err as Error).message);
        }
    }, [prefill, showWarning, t]);

    /** Create the listing; a buyer who posts becomes a private seller. */
    const create = async (property: Property): Promise<Property> => {
        const created = await createListing(property);
        await notifyCreated(created);
        if (currentUser?.role === UserRole.BUYER) await updateUser({ role: UserRole.PRIVATE_SELLER });
        return created;
    };

    const submit = useListingSubmit({
        alerts, t, listingData, selectedRole, setFieldErrors, setPendingPropertyData, focusFirstError,
        currentUser, propertyToEdit, images, floorplans, defaultFloorLabel: plans.defaultLabel,
        selectedCountry, selectedCity, openHouseDrafts, auctionForm, setAuctionError, wantToPromote,
        runValidation: validation.runValidation, setStep, onSaved: scheduleDashboardRedirect,
        createNow: async property => {
            await create(property);
            setStep('success');
            scheduleDashboardRedirect();
        },
        updateListing,
        openAuth: () => dialogActions.openAuth('signup'),
    });

    const promotion = usePromotionPayment({
        pendingPropertyData, setPendingPropertyData, signedIn: !!currentUser, create,
        setIsSubmitting: submit.setIsSubmitting, setStep, onSaved: scheduleDashboardRedirect, showError, t,
    });

    const ai = useAiDescription({
        images, listingData, setListingData, selectedCountry, selectedCity, language, aiPropertyType, setStep,
        flagMissingImages: () => setFieldErrors(prev => ({ ...prev, images: t('newListing:validation.imagesRequired', 'Please upload at least one image.') })),
        scrollToTop: scrollPageToTop, showError, showWarning, t,
    });

    const fields = useListingFieldHandlers(setListingData);

    // --- Preview ---
    const [previewProperty, setPreviewProperty] = useState<Property | null>(null);
    const { runValidation } = validation;
    const handleGoToPreview = useCallback(() => {
        // Don't preview a listing that can't be published - highlight what's missing instead
        if (!runValidation()) return;
        setPreviewProperty(buildPreviewProperty(
            listingData, images, floorplans, selectedCountry, selectedCity, selectedRole, currentUser, propertyToEdit,
        ));
        setStep('preview');
        scrollPageToTop();
    }, [runValidation, listingData, images, floorplans, selectedCountry, selectedCity, selectedRole, currentUser, propertyToEdit]);

    const handleBackToForm = useCallback(() => {
        setStep('form');
        scrollPageToTop();
    }, []);

    // Ask before leaving a new listing that has content (back button, links).
    // Sending, or a listing already created, lets the navigation through.
    const { draftDoneRef } = draft;
    const { submitLockRef } = submit;
    const leaveBypassRef = useMemo(() => ({
        get current() { return draftDoneRef.current || submitLockRef.current; },
    }), [draftDoneRef, submitLockRef]);
    const leaveGuard = { dirty: draft.hasUnsavedContent, bypassRef: leaveBypassRef, onDiscard: draft.abandonDraft };

    return {
        // State
        mode, setMode,
        step, setStep,
        images, setImages,
        setPhotoSpots: photos.setPhotoSpots,
        floorplans, removeFloorplan: plans.removeFloorplan, renameFloorplan: plans.renameFloorplan, replaceFloorplan: plans.replaceFloorplan,
        openHouseDrafts, setOpenHouseDrafts,
        auctionForm, setAuctionForm, auctionError,
        listingData, setListingData,
        language, setLanguage,
        aiPropertyType, setAiPropertyType,
        isSubmitting: submit.isSubmitting,
        isGenerating: ai.isGenerating,
        wantToPromote, setWantToPromote,
        pendingPropertyData,
        selectedRole, setSelectedRole,
        uploadProgress: submit.uploadProgress,
        isCompressing: photos.isCompressing,
        isUploading: submit.isUploading,
        selectedCountry, selectedCity, availableCities: place.availableCities,
        previewProperty,
        fieldErrors: validation.fieldErrors,
        restoredDraft: draft.restoredDraft, discardDraft,
        leaveGuard,
        // Computed
        getZoomLevel: place.getZoomLevel, cityData: place.cityData,
        // Handlers
        handleCountryChange: place.handleCountryChange, handleCityChange: place.handleCityChange,
        handleMapLocationChange: place.handleMapLocationChange, handleMapAddressChange: place.handleMapAddressChange,
        handleImageChange: photos.handleImageChange, handleFloorplanImageChange: plans.handleFloorplanImageChange,
        removeImage: photos.removeImage,
        handleDragStart: photos.handleDragStart, handleDragEnter: photos.handleDragEnter,
        handleDragEnd: photos.handleDragEnd, handleDrop: photos.handleDrop,
        handleGenerate: ai.handleGenerate,
        ...fields,
        handleGoToPreview, handleBackToForm,
        handleSubmit: submit.handleSubmit,
        handlePromotionPaymentSuccess: promotion.handlePromotionPaymentSuccess,
        handlePostWithoutPromotion: promotion.handlePostWithoutPromotion,
        // Refs
        formContainerRef,
        // Context values needed by the wrapper
        currentUser, isAuthenticating, isLoadingUserData,
    };
};
