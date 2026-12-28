import { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { FloorplanLevel, FloorplanSpot, Property, PropertyImage, PropertyImageTag, UserRole } from '@/types';
import { sanitizeFloorplanSpot, MAX_FLOORPLANS, MAX_FLOORPLAN_LABEL } from '@/shared/utils/validation';
import { getFloorPlans, spotFloor } from '@/shared/utils/floorplans';
import type { PropertyType } from '@/shared/types/property.types';
import { generateDescriptionFromImages, calculatePropertyDistances, LocationContext } from '@/services/geminiService';
import { useAppContext } from '@/context/AppContext';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { useAlert } from '@/context/AlertContext';
import { BALKAN_LOCATIONS, CityData } from '@/utils/balkanLocations';
import * as api from '@/services/apiService';
import imageCompression from 'browser-image-compression';
import { convertToUploadableImage, isHeicFile, needsConversion } from '@/shared/utils/imageConversion';
import { PLAN_LISTING_LIMITS } from '@/shared/utils/subscriptionHelpers';
import { SubscriptionPlan } from '@/shared/types/user.types';
import { apiRequest } from '@/src/shared/api';
import {
    draftKey, draftHasContent, saveListingDraft, loadListingDraft, clearListingDraft,
    toStoredImage, fromStoredImage, fromStoredFloorplan, LISTING_DRAFT_TTL_MS,
    type ListingDraft, type StoredImage,
} from '../utils/listingDraftStorage';
import { ListingData, ImageData, FloorPlanDraft, Step, Mode, initialListingData, ALL_VALID_TAGS, FieldErrors, orderedErrorFields, fieldAnchorId, validateListing, SUCCESS_REDIRECT_MS } from './ListingFormHelpers';
import { balconyFlag, extraSpacesFrom } from '../domain/extraSpaces';
import { spaceFormItemsFrom, spaceItemsPayload, spaceKindsForType } from '../domain/spaceItems';
import { buildConstructionFields, normalizeConstructionStatus } from '@/shared/property/construction';
import { stripAttributesForType } from '@/shared/property/typeAttributes';
import { resolveTotalArea } from '@/shared/property/area';
import { FILE_LIMITS } from '@/src/shared/constants/app.constants';
import type { TourRoom } from '@/src/features/virtual-tour';
import { useListingTour } from '../presentation/hooks/useListingTour';
import type { OpenHouseDraft } from '@/src/features/open-houses/types';
import type { ListingAuction } from '@/src/shared/types/property.types';
import { auctionToForm, draftAuction, type AuctionError, type AuctionFormValues } from '@/src/features/auctions/utils/auctionDraft';

/**
 * Maximum images a listing can carry. The backend applies the same cap to both
 * /api/properties/upload-images and /api/ai/generate-description; exceeding it
 * makes multer abort the multipart request with "Unexpected field".
 */
const MAX_IMAGES = FILE_LIMITS.MAX_IMAGES_PER_PROPERTY;

/**
 * Scrolls the listing flow back to the top of the page. The app scrolls inside
 * `main#main-content` (see App.tsx) rather than the window, so resetting the
 * window alone leaves the new step rendered wherever the previous, much taller
 * step had been scrolled to.
 */
function scrollPageToTop() {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
    document.getElementById('main-content')?.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    document.querySelectorAll<HTMLElement>('[data-scroll-container]').forEach(el => {
        el.scrollTop = 0;
    });
}

/**
 * The area fields as the form holds them, for `resolveTotalArea` to pick the
 * listing's total from. A 0 is spelled `undefined`: on this form an empty
 * box reads as 0, which means "not filled in", never "0 m²".
 */
const areaFieldsOf = (listingData: ListingData) => ({
    propertyType: listingData.propertyType,
    sqft: Number(listingData.sq_meters) || undefined,
    grossArea: Number(listingData.grossArea) || undefined,
    netArea: Number(listingData.netArea) || undefined,
    buildingArea: Number(listingData.buildingArea) || undefined,
    landArea: Number(listingData.landArea) || undefined,
    openPlanArea: Number(listingData.openPlanArea) || undefined,
});

/** Builds a preview Property object from form state (no API calls, no uploads). */
export function buildPreviewProperty(
    listingData: ListingData,
    images: ImageData[],
    floorplans: FloorPlanDraft[],
    tourRooms: TourRoom[],
    selectedCountry: string,
    selectedCity: string,
    selectedRole: UserRole,
    currentUser: { id: string; name: string; phone?: string; avatarUrl?: string } | null,
    propertyToEdit: Property | null,
): Property {
    const imageUrls = images.map((img, index) => {
        const tagInfo = listingData.image_tags.find(t => t.index === index);
        return {
            url: img.previewUrl,
            tag: (tagInfo?.tag as PropertyImageTag) || 'other',
            ...(img.floorplanSpot ? { floorplanSpot: img.floorplanSpot } : {}),
        };
    });

    return {
        id: propertyToEdit?.id || `preview-${Date.now()}`,
        propertyId: listingData.propertyId.trim() || undefined,
        sellerId: currentUser?.id || '',
        listingType: listingData.listingType || 'sale',
        status: propertyToEdit?.status || 'active',
        title: listingData.title.trim() || undefined,
        price: Number(listingData.price),
        isNegotiable: listingData.isNegotiable || undefined,
        address: listingData.streetAddress.trim(),
        city: selectedCity,
        country: selectedCountry,
        beds: Number(listingData.bedrooms),
        baths: Number(listingData.bathrooms),
        livingRooms: Number(listingData.livingRooms),
        kitchens: Number(listingData.kitchens),
        diningRooms: Number(listingData.diningRooms),
        toilets: Number(listingData.toilets),
        storageRooms: Number(listingData.storageRooms),
        offices: Number(listingData.offices),
        openPlanArea: Number(listingData.openPlanArea),
        landArea: Number(listingData.landArea),
        buildingArea: Number(listingData.buildingArea),
        grossArea: Number(listingData.grossArea),
        netArea: Number(listingData.netArea),
        parkingType: listingData.parkingType,
        // A blank total-area box is backfilled from whichever breakdown the
        // type collects (gross/net, land/building, open-plan), so the preview
        // and the submitted listing never show "0 m²" next to a real number.
        sqft: resolveTotalArea(areaFieldsOf(listingData)),
        ...buildConstructionFields({
            constructionStatus: listingData.constructionStatus,
            expectedCompletionYear: listingData.expected_completion_year,
            yearBuilt: listingData.year_built,
        }),
        parking: Number(listingData.parking_spots),
        ...extraSpacesFrom(listingData),
        spaceItems: spaceItemsPayload(listingData, spaceKindsForType(listingData.propertyType)),
        description: listingData.description,
        specialFeatures: listingData.specialFeatures,
        materials: listingData.materials,
        amenities: listingData.amenities,
        tourUrl: listingData.tourUrl,
        virtualTour360Url: listingData.virtualTour360Url || undefined,
        tourRooms,
        hasVirtualTour360: !!listingData.virtualTour360Url || tourRooms.length > 0,
        // No stock photo stand-in: persisting one would make a listing without
        // photos indistinguishable from one that has them. The UI has its own
        // placeholder for the empty case.
        imageUrl: images.length > 0 ? images[0].previewUrl : '',
        images: imageUrls,
        lat: listingData.lat,
        lng: listingData.lng,
        seller: {
            type: selectedRole === UserRole.AGENT ? 'agent' : 'private',
            name: currentUser?.name || '',
            phone: currentUser?.phone,
            avatarUrl: currentUser?.avatarUrl,
            avatarOptions: currentUser?.avatarOptions,
            gender: currentUser?.gender,
        },
        propertyType: listingData.propertyType,
        floorNumber: Number(listingData.floorNumber) || undefined,
        totalFloors: Number(listingData.totalFloors) || undefined,
        floorplanUrl: floorplans[0]?.previewUrl || undefined,
        floorplans: floorplans.map(f => ({ url: f.previewUrl, label: f.label })),
        createdAt: propertyToEdit?.createdAt || Date.now(),
        lastRenewed: Date.now(),
        views: propertyToEdit?.views || 0,
        saves: propertyToEdit?.saves || 0,
        inquiries: propertyToEdit?.inquiries || 0,
        createdAsRole: selectedRole,
        hasBalcony: balconyFlag(listingData.hasBalcony, listingData),
        hasGarden: listingData.hasGarden ?? false,
        hasElevator: listingData.hasElevator ?? false,
        hasSecurity: listingData.hasSecurity ?? false,
        hasAirConditioning: listingData.hasAirConditioning ?? false,
        hasPool: listingData.hasPool ?? false,
        petsAllowed: listingData.petsAllowed ?? false,
        furnishing: listingData.furnishing !== 'any' ? listingData.furnishing : undefined,
        heatingType: listingData.heatingType !== 'any' ? listingData.heatingType : undefined,
        condition: listingData.condition !== 'any' ? listingData.condition : undefined,
        viewType: listingData.viewType !== 'any' ? listingData.viewType : undefined,
        energyRating: listingData.energyRating !== 'any' ? listingData.energyRating : undefined,
        orientation: listingData.orientation !== 'any' ? listingData.orientation : undefined,
        ...(listingData.listingType === 'rent' ? {
            rentPeriod: listingData.rentPeriod || 'monthly',
            securityDeposit: Number(listingData.securityDeposit) || 0,
            minimumLeaseDuration: Number(listingData.minimumLeaseDuration) || 1,
            maximumLeaseDuration: Number(listingData.maximumLeaseDuration) || 12,
            availableFrom: listingData.availableFrom ? new Date(listingData.availableFrom).getTime() : undefined,
            utilitiesIncluded: listingData.utilitiesIncluded ?? false,
            internetIncluded: listingData.internetIncluded ?? false,
            tenantRequirements: listingData.tenantRequirements || [],
            maxOccupants: Number(listingData.maxOccupants) || 1,
        } : {}),
        ...(listingData.propertyType === 'luxury-villa' && listingData.listingType === 'rent' ? {
            checkInTime: listingData.checkInTime || '14:00',
            checkOutTime: listingData.checkOutTime || '11:00',
            cleaningFee: Number(listingData.cleaningFee) || 0,
            cancellationPolicy: listingData.cancellationPolicy || undefined,
            breakfastIncluded: listingData.breakfastIncluded ?? false,
            towelsIncluded: listingData.towelsIncluded ?? false,
            parkingIncluded: listingData.parkingIncluded ?? false,
        } : {}),
        ...(listingData.visitAvailability.enabled ? {
            visitAvailability: listingData.visitAvailability,
        } : {}),
    } as Property;
}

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

export const useListingForm = (
    propertyToEdit: Property | null,
    prefill?: ListingPrefill | null,
    initialListingType: 'sale' | 'rent' = 'sale',
) => {
    const { t } = useTranslation(['newListing', 'seller', 'common', 'validation', 'modals']);
    const { state, dispatch, updateUser, createListing, updateListing } = useAppContext();
    const { currentUser, properties, isPricingModalOpen, pendingProperty, isAuthenticating, isLoadingUserData } = state;
    const { showError, showWarning, showSuccess, showInfo, closeAlert } = useAlert();
    const [mode, setMode] = useState<Mode>('manual');
    const [step, setStep] = useState<Step>('init');
    const [images, setImages] = useState<ImageData[]>([]);
    // One entry per floor (Floor 1, Floor 2, Attic…), in order.
    const [floorplans, setFloorplans] = useState<FloorPlanDraft[]>([]);
    // The listing's own 360° rooms (their pictures are already uploaded).
    const tour = useListingTour();
    const { setRooms: setTourRooms, remapFloors: remapTourFloors } = tour;
    // Optional open houses for a new listing — empty unless the seller adds one.
    const [openHouseDrafts, setOpenHouseDrafts] = useState<OpenHouseDraft[]>([]);
    // Optional auction — null unless the seller switches it on (or the listing has one).
    const [auctionForm, setAuctionFormState] = useState<AuctionFormValues | null>(() => auctionToForm(propertyToEdit?.auction));
    const [auctionError, setAuctionError] = useState<AuctionError | null>(null);
    const setAuctionForm = useCallback((next: AuctionFormValues | null) => {
        setAuctionFormState(next);
        setAuctionError(null);
        // A server complaint about the old values no longer applies.
        setFieldErrors(prev => (prev.auction ? { ...prev, auction: '' } : prev));
    }, []);

    /** Set every photo's floor plan spot at once (index-aligned with images). */
    const setPhotoSpots = useCallback((spots: (FloorplanSpot | undefined)[]) => {
        setImages(prev => prev.map((img, i) => {
            const { floorplanSpot: _old, ...rest } = img;
            return spots[i] ? { ...rest, floorplanSpot: spots[i] } : rest;
        }));
    }, []);

    /**
     * Photo spots are positions on one floor's plan. Replacing that plan
     * drops the spots on it; removing a floor drops its spots and moves the
     * spots on later floors down one.
     */
    const remapPhotoSpots = useCallback((map: (floor: number) => number | null) => {
        setImages(prev => prev.map(img => {
            if (!img.floorplanSpot) return img;
            const next = map(spotFloor(img.floorplanSpot));
            const { floorplanSpot, ...rest } = img;
            if (next === null) return rest;
            const { floor: _f, ...spot } = floorplanSpot;
            return { ...rest, floorplanSpot: next > 0 ? { ...spot, floor: next } : spot };
        }));
    }, []);

    const removeFloorplan = useCallback((index: number) => {
        setFloorplans(prev => prev.filter((_, i) => i !== index));
        const floorAfter = (floor: number) => (floor === index ? null : floor > index ? floor - 1 : floor);
        remapPhotoSpots(floorAfter);
        remapTourFloors(floorAfter);
    }, [remapPhotoSpots, remapTourFloors]);

    const renameFloorplan = useCallback((index: number, label: string) => {
        setFloorplans(prev => prev.map((f, i) => (i === index ? { ...f, label: label.slice(0, MAX_FLOORPLAN_LABEL) } : f)));
    }, []);

    const [listingData, setListingData] = useState<ListingData>({
        ...initialListingData,
        listingType: propertyToEdit?.listingType || initialListingType,
    });
    const [language, setLanguage] = useState('English');
    const [aiPropertyType, setAiPropertyType] = useState<PropertyType>('house');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [wantToPromote, setWantToPromote] = useState(false);
    const [pendingPropertyData, setPendingPropertyData] = useState<Property | null>(null);

    // Smart role selection: Buyer Pro users always post as private_seller.
    // Non-pro buyers (shouldn't reach here) also fall back to private_seller.
    const getInitialRole = (): UserRole => {
        const currentRole = currentUser?.activeRole || currentUser?.role;

        // Buyers always post under private_seller role context
        if (currentRole === 'buyer' || (currentRole as string) === (UserRole.BUYER as string)) {
            return UserRole.PRIVATE_SELLER;
        }

        // Use current role if it's already a seller role
        return currentRole as UserRole || UserRole.PRIVATE_SELLER;
    };

    const [selectedRole, setSelectedRole] = useState<UserRole>(getInitialRole());

    // Upload Progress State
    const [uploadProgress, setUploadProgress] = useState<number>(0);
    const [isCompressing, setIsCompressing] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const [isGenerating, setIsGenerating] = useState(false);

    // Drag & Drop State
    const dragItem = useRef<number | null>(null);
    const dragOverItem = useRef<number | null>(null);

    // Form container ref for scrolling
    const formContainerRef = useRef<HTMLDivElement>(null);

    // Location State
    const [selectedCountry, setSelectedCountry] = useState('');
    const [selectedCity, setSelectedCity] = useState('');
    const [availableCities, setAvailableCities] = useState<CityData[]>([]);

    // Inline validation errors, keyed by field name. Fields present here are
    // highlighted in red in the form until the user fixes them.
    const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

    // The success screen redirects to the dashboard on a timer. Keeping the id
    // lets us cancel it if the seller navigates away first — otherwise the
    // pending dispatch yanks them back to the dashboard from wherever they went.
    const redirectTimerRef = useRef<number | null>(null);

    const scheduleDashboardRedirect = useCallback(() => {
        if (redirectTimerRef.current !== null) {
            window.clearTimeout(redirectTimerRef.current);
        }
        redirectTimerRef.current = window.setTimeout(() => {
            redirectTimerRef.current = null;
            navigate(prefill?.redirectTo ?? paths.account());
        }, SUCCESS_REDIRECT_MS);
    }, [prefill?.redirectTo]);

    useEffect(() => () => {
        if (redirectTimerRef.current !== null) {
            window.clearTimeout(redirectTimerRef.current);
            redirectTimerRef.current = null;
        }
    }, []);

    // Jump back to the top whenever the flow lands on a terminal/interstitial
    // step. Without this the page keeps the scroll position from the long form,
    // which left the success message off-screen with only the footer visible.
    useEffect(() => {
        if (step !== 'success' && step !== 'loading' && step !== 'payment') return;
        scrollPageToTop();
        // Run again after the shorter step has painted: the container shrinks as
        // the form unmounts, and some browsers restore the old offset on reflow.
        const raf = requestAnimationFrame(scrollPageToTop);
        return () => cancelAnimationFrame(raf);
    }, [step]);

    // Track modal state to react to it closing
    const wasModalOpen = useRef(isPricingModalOpen);
    useEffect(() => {
        if (wasModalOpen.current && !isPricingModalOpen && pendingProperty) {
            // Get listing limit from PLAN_LISTING_LIMITS (source of truth) with fallbacks
            const productId = currentUser?.subscription?.productId as SubscriptionPlan | undefined;
            const listingsLimit = currentUser?.subscription?.listingsLimit || (productId && PLAN_LISTING_LIMITS[productId]) || 3;
            const tierName = currentUser?.subscription?.tier === 'pro' ? 'Pro' : 'Free';
            showError(t('seller:errors.listingLimitReached'), t('seller:errors.listingLimitMessage', { tierName, limit: listingsLimit }));
            dispatch({ type: 'SET_PENDING_PROPERTY', payload: null });
        }
        wasModalOpen.current = isPricingModalOpen;
    }, [isPricingModalOpen, pendingProperty, currentUser?.subscription, dispatch, showError]);

    const seed = propertyToEdit ?? prefill?.property ?? null;

    /** Tell the prefill's owner the listing now exists. Its failure must not undo the create. */
    const notifyCreated = useCallback(async (created: Property) => {
        if (!prefill) return;
        try {
            await prefill.onCreated(created);
        } catch (err) {
            showWarning(t('common:errors.generic', 'Something went wrong'), (err as Error).message);
        }
    }, [prefill, showWarning, t]);

    // Populate form when editing, or when prefilling a new listing (imported feed draft)
    useEffect(() => {
        if (seed) {
            setMode('manual');
            setStep('form');

            setListingData({
                propertyId: seed.propertyId || '',
                title: seed.title || '',
                listingType: seed.listingType || 'sale',
                streetAddress: seed.address || '',
                price: seed.price,
                isNegotiable: seed.isNegotiable || false,
                bedrooms: seed.beds,
                bathrooms: seed.baths,
                livingRooms: seed.livingRooms,
                kitchens: seed.kitchens || 0,
                diningRooms: seed.diningRooms || 0,
                toilets: seed.toilets || 0,
                storageRooms: seed.storageRooms || 0,
                offices: seed.offices || 0,
                openPlanArea: seed.openPlanArea || 0,
                landArea: seed.landArea || 0,
                buildingArea: seed.buildingArea || 0,
                grossArea: seed.grossArea || 0,
                netArea: seed.netArea || 0,
                parkingType: seed.parkingType || 'garage',
                sq_meters: seed.sqft,
                year_built: seed.yearBuilt,
                constructionStatus: normalizeConstructionStatus(seed.constructionStatus),
                expected_completion_year: seed.expectedCompletionYear || 0,
                parking_spots: seed.parking,
                ...extraSpacesFrom(seed),
                spaceItems: spaceFormItemsFrom(seed),
                specialFeatures: seed.specialFeatures || [],
                materials: seed.materials || [],
                amenities: seed.amenities || [],
                description: seed.description || '',
                tourUrl: seed.tourUrl || '',
                virtualTour360Url: seed.virtualTour360Url || '',
                propertyType: seed.propertyType || 'house',
                floorNumber: seed.floorNumber || 0,
                totalFloors: seed.totalFloors || 0,
                image_tags: (seed.images || []).map((img, index) => ({
                    index,
                    tag: (typeof img === 'object' && img?.tag) || 'other'
                })),
                lat: seed.lat || 0,
                lng: seed.lng || 0,
                hasBalcony: seed.hasBalcony,
                hasGarden: seed.hasGarden,
                hasElevator: seed.hasElevator,
                hasSecurity: seed.hasSecurity,
                hasAirConditioning: seed.hasAirConditioning,
                hasPool: seed.hasPool,
                petsAllowed: seed.petsAllowed,
                // Advanced property features
                furnishing: seed.furnishing || 'any',
                heatingType: seed.heatingType || 'any',
                condition: seed.condition || 'any',
                viewType: seed.viewType || 'any',
                energyRating: seed.energyRating || 'any',
                orientation: seed.orientation || 'any',
                // Rental-specific fields
                rentPeriod: seed.rentPeriod || 'monthly',
                securityDeposit: seed.securityDeposit || 0,
                minimumLeaseDuration: seed.minimumLeaseDuration || 1,
                maximumLeaseDuration: seed.maximumLeaseDuration || 12,
                availableFrom: seed.availableFrom ? new Date(seed.availableFrom).toISOString().split('T')[0] : '',
                utilitiesIncluded: seed.utilitiesIncluded || false,
                internetIncluded: seed.internetIncluded || false,
                tenantRequirements: seed.tenantRequirements || [],
                maxOccupants: seed.maxOccupants || 1,
                // Daily rental fields (short-stay / luxury villa)
                checkInTime: seed.checkInTime || '14:00',
                checkOutTime: seed.checkOutTime || '11:00',
                cleaningFee: seed.cleaningFee || 0,
                cancellationPolicy: seed.cancellationPolicy || '',
                breakfastIncluded: seed.breakfastIncluded || false,
                towelsIncluded: seed.towelsIncluded || false,
                parkingIncluded: seed.parkingIncluded || false,
                // Visit availability
                visitAvailability: seed.visitAvailability || {
                    enabled: false,
                    days: [1, 2, 3, 4, 5],
                    startTime: '09:00',
                    endTime: '18:00',
                    slotDurationMinutes: 30,
                    notes: '',
                },
            });

            // Set country and city from property
            setSelectedCountry(seed.country || '');
            setSelectedCity(seed.city || '');

            // Load cities for the country
            const country = BALKAN_LOCATIONS.find(c => c.name === seed.country);
            if (country) {
                setAvailableCities(country.cities);
            }

            // Robustly load existing images - handle both object and string formats
            const existingImages: ImageData[] = (seed.images || []).map(img => {
                // Handle both {url: string} objects and plain string URLs
                const imageUrl = typeof img === 'string' ? img : (img?.url || (img as any)?.previewUrl || '');
                const floorplanSpot = typeof img === 'string' ? undefined : sanitizeFloorplanSpot(img?.floorplanSpot);
                return { file: null, previewUrl: imageUrl, ...(floorplanSpot ? { floorplanSpot } : {}) };
            }).filter(img => img.previewUrl); // Filter out any empty URLs
            setImages(existingImages);
            // Log removed
            setFloorplans(getFloorPlans(seed).map((f, i) => ({
                file: null,
                previewUrl: f.url,
                publicId: propertyToEdit ? f.publicId : undefined,
                label: f.label || t('seller:createListing.floors.defaultLabel', 'Floor {{n}}', { n: i + 1 }),
            })));
            // A listing started from another one can't use that one's pictures.
            setTourRooms(propertyToEdit?.tourRooms ?? []);
        }
    }, [seed]);

    // Handle country selection
    const handleCountryChange = useCallback((e: React.ChangeEvent<HTMLSelectElement>) => {
        const countryName = e.target.value;
        setSelectedCountry(countryName);
        setSelectedCity(''); // Reset city when country changes

        const country = BALKAN_LOCATIONS.find(c => c.name === countryName);
        if (country) {
            setAvailableCities(country.cities);
            // Reset coordinates when country changes
            setListingData(prev => ({ ...prev, lat: 0, lng: 0 }));
        } else {
            setAvailableCities([]);
        }
    }, []);

    // Handle city selection
    const handleCityChange = useCallback((e: React.ChangeEvent<HTMLSelectElement>) => {
        const cityName = e.target.value;
        setSelectedCity(cityName);

        const city = availableCities.find(c => c.name === cityName);
        if (city) {
            setListingData(prev => ({
                ...prev,
                lat: city.lat,
                lng: city.lng,
                streetAddress: `${cityName}, ${selectedCountry}`,
            }));
        }
    }, [availableCities, selectedCountry]);

    // Zoom level - moderate zoom to allow easy navigation and exploration
    const getZoomLevel = useMemo(() => {
        return listingData.streetAddress.trim() ? 16 : 13;
    }, [listingData.streetAddress]);

    // Memoize city data calculation to avoid IIFE in JSX (fixes hooks render error)
    const cityData = useMemo(() => {
        if (!selectedCountry || !selectedCity) return null;
        const countryData = BALKAN_LOCATIONS.find(c => c.name === selectedCountry);
        return countryData?.cities.find(c => c.name === selectedCity) || null;
    }, [selectedCountry, selectedCity]);

    const handleMapLocationChange = useCallback((newLat: number, newLng: number) => {
        setListingData(prev => ({
            ...prev,
            lat: newLat,
            lng: newLng,
        }));
    }, []);

    const handleMapAddressChange = useCallback((searchedLocation: string) => {
        setListingData(prev => ({
            ...prev,
            streetAddress: searchedLocation,
        }));
    }, []);

    const handleImageChange = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
        // Handle case when user cancels file picker - don't clear existing images
        if (!e.target.files || e.target.files.length === 0) {
            // Reset the input so the same file can be selected again
            e.target.value = '';
            return;
        }

        const files = Array.from(e.target.files);

        // Check image count limits - always append to existing images
        const currentImageCount = images.length;
        const totalCount = currentImageCount + files.length;
        let filesToProcess = files;

        if (totalCount > MAX_IMAGES) {
            const availableSlots = MAX_IMAGES - currentImageCount;
            if (availableSlots <= 0) {
                showWarning(t('newListing:imageUpload.maxImages', { count: MAX_IMAGES }), t('newListing:errors.removeImagesFirst'));
                e.target.value = '';
                return;
            }
            showWarning(t('newListing:imageUpload.maxImages', { count: MAX_IMAGES }), t('newListing:errors.onlyMoreImages', { count: availableSlots }));
            filesToProcess = files.slice(0, availableSlots);
        }

        // Compress images on the client side for faster uploads
        setIsCompressing(true);

        try {
            const compressionOptions = {
                maxSizeMB: 1, // Maximum file size in MB
                maxWidthOrHeight: 1920, // Max dimension
                useWebWorker: true, // Use web worker for better performance
                fileType: 'image/jpeg', // Convert to JPEG for better compression
                initialQuality: 0.8, // Good quality while reducing size
            };

            const compressedImages: ImageData[] = [];
            const failedFileNames: string[] = [];

            // Process images in batches for better performance
            for (let i = 0; i < filesToProcess.length; i++) {
                const file = filesToProcess[i];

                // Convert HEIC/HEIF (and other browser-unsupported formats) to JPEG
                // first — otherwise the canvas-based compressor can't decode them and
                // we'd end up uploading a broken image.
                const normalizedFile = await convertToUploadableImage(file);

                // If the file still needs conversion here, the HEIC decoder failed
                // (e.g. dependency not installed / unsupported variant). Never push a
                // raw HEIC — browsers can't render it, so it would show a broken
                // preview and upload broken. Skip it and report it to the user.
                if (needsConversion(normalizedFile)) {
                    failedFileNames.push(file.name);
                    continue;
                }

                try {
                    const compressedFile = await imageCompression(normalizedFile, compressionOptions);
                    compressedImages.push({
                        file: compressedFile,
                        previewUrl: URL.createObjectURL(compressedFile)
                    });
                } catch (compressionError) {
                    // Compression failed but the format is already browser-friendly
                    // (JPEG/PNG/etc.) — use the normalized file directly.
                    compressedImages.push({
                        file: normalizedFile,
                        previewUrl: URL.createObjectURL(normalizedFile)
                    });
                }
            }

            if (failedFileNames.length > 0) {
                showError(
                    t('newListing:errors.imageProcessingFailed', 'Image Processing Failed'),
                    t(
                        'newListing:errors.heicConversionFailed',
                        "We couldn't convert {{files}}. Please try re-saving it as JPEG or PNG and upload again.",
                        { files: failedFileNames.join(', ') }
                    )
                );
            }

            // Always append new images to existing ones
            setImages(prev => {
                const newImages = [...prev, ...compressedImages];
                // Update image tags for new images
                const newStartIndex = prev.length;
                setListingData(prevData => ({
                    ...prevData,
                    image_tags: [
                        ...prevData.image_tags,
                        ...compressedImages.map((_, i) => ({ index: newStartIndex + i, tag: 'other' }))
                    ]
                }));
                return newImages;
            });

            // Log removed
        } catch (error) {
            // Error removed
            showError(t('newListing:errors.imageProcessingFailed'), t('newListing:errors.failedToProcessImages'));
        } finally {
            setIsCompressing(false);
            // Reset input so the same files can be selected again if needed
            e.target.value = '';
        }
    }, [images, showWarning, showError, t]);

    /**
     * Validate, convert (HEIC → JPEG) and compress one floor plan file.
     * Returns null, after telling the user why, when it can't be used.
     */
    const prepareFloorplanFile = useCallback(async (file: File): Promise<File | null> => {
        // Validate file format. HEIC/HEIF is accepted here because it's
        // converted to JPEG below before compression/upload.
        const ALLOWED_FORMATS = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml'];
        if (!ALLOWED_FORMATS.includes(file.type) && !isHeicFile(file)) {
            showError(
                t('newListing:floorplan.invalidFormat', 'Invalid File Format'),
                t('newListing:floorplan.invalidFormatMessage', 'Please upload a valid image file (JPEG, PNG, WebP, GIF, HEIC, or SVG).')
            );
            return null;
        }

        // Validate file size (max 10MB before compression)
        const MAX_FILE_SIZE = 10 * 1024 * 1024;
        if (file.size > MAX_FILE_SIZE) {
            showError(
                t('newListing:floorplan.fileTooLarge', 'File Too Large'),
                t('newListing:floorplan.fileTooLargeMessage', 'Floor plan image must be under 10MB. Your file is {{size}}MB.', { size: (file.size / (1024 * 1024)).toFixed(1) })
            );
            return null;
        }

        // Convert HEIC/HEIF to JPEG before the canvas-based compressor runs.
        const normalizedFile = await convertToUploadableImage(file);

        // Conversion failed and it's still HEIC — don't set a broken preview.
        if (needsConversion(normalizedFile)) {
            showError(
                t('newListing:floorplan.invalidFormat', 'Invalid File Format'),
                t(
                    'newListing:errors.heicConversionFailed',
                    "We couldn't convert {{files}}. Please try re-saving it as JPEG or PNG and upload again.",
                    { files: file.name }
                )
            );
            return null;
        }

        try {
            return await imageCompression(normalizedFile, {
                maxSizeMB: 0.5,
                maxWidthOrHeight: 1920,
                useWebWorker: true,
                fileType: 'image/jpeg' as const,
                initialQuality: 0.8,
            });
        } catch {
            // Compression failed but the format is already browser-friendly.
            return normalizedFile;
        }
    }, [showError, t]);

    /** Add one floor per chosen file (Floor 1, Floor 2…). */
    const handleFloorplanImageChange = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = Array.from(e.target.files || []);
        e.target.value = '';
        if (files.length === 0) return;
        const room = MAX_FLOORPLANS - floorplans.length;
        if (room <= 0) {
            showWarning(
                t('seller:createListing.floors.limitTitle', 'Floor plan limit reached'),
                t('seller:createListing.floors.limit', 'A listing can have up to {{max}} floor plans.', { max: MAX_FLOORPLANS })
            );
            return;
        }
        setIsCompressing(true);
        try {
            const prepared: File[] = [];
            for (const file of files.slice(0, room)) {
                const ready = await prepareFloorplanFile(file);
                if (ready) prepared.push(ready);
            }
            setFloorplans(prev => [
                ...prev,
                ...prepared.map((file, i) => ({
                    file,
                    previewUrl: URL.createObjectURL(file),
                    label: t('seller:createListing.floors.defaultLabel', 'Floor {{n}}', { n: prev.length + i + 1 }),
                })),
            ]);
        } finally {
            setIsCompressing(false);
        }
    }, [floorplans.length, prepareFloorplanFile, showWarning, t]);

    /** Swap one floor's plan image; photo spots on that floor no longer apply. */
    const replaceFloorplan = useCallback(async (index: number, e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        e.target.value = '';
        if (!file) return;
        setIsCompressing(true);
        try {
            const ready = await prepareFloorplanFile(file);
            if (!ready) return;
            setFloorplans(prev => prev.map((f, i) => (i === index ? { ...f, file: ready, publicId: undefined, previewUrl: URL.createObjectURL(ready) } : f)));
            const floorAfter = (floor: number) => (floor === index ? null : floor);
            remapPhotoSpots(floorAfter);
            remapTourFloors(floorAfter);
        } finally {
            setIsCompressing(false);
        }
    }, [prepareFloorplanFile, remapPhotoSpots, remapTourFloors]);

    const handleListingTypeChange = useCallback((val: string) => {
        setListingData(prev => ({
            ...prev,
            listingType: val as 'sale' | 'rent',
            // A luxury villa switched to rent defaults to per-night (daily) pricing.
            ...(val === 'rent' && prev.propertyType === 'luxury-villa' ? { rentPeriod: 'daily' as const } : {}),
        }));
    }, []);

    const handleVisitAvailabilityChange = useCallback((patch: Partial<ListingData['visitAvailability']>) => {
        setListingData(prev => ({
            ...prev,
            visitAvailability: { ...prev.visitAvailability, ...patch },
        }));
    }, []);

    const handleVisitDayToggle = useCallback((day: number) => {
        setListingData(prev => {
            const days = prev.visitAvailability.days.includes(day)
                ? prev.visitAvailability.days.filter(d => d !== day)
                : [...prev.visitAvailability.days, day];
            return { ...prev, visitAvailability: { ...prev.visitAvailability, days } };
        });
    }, []);

    const removeImage = useCallback((indexToRemove: number) => {
        setImages(prevImages => prevImages.filter((_, index) => index !== indexToRemove));
        setListingData(prev => {
            const newTags = prev.image_tags
                .filter(tag => tag.index !== indexToRemove)
                .map(tag => (tag.index > indexToRemove ? { ...tag, index: tag.index - 1 } : tag));
            return { ...prev, image_tags: newTags };
        });
    }, []);

    // --- Drag & Drop Handlers ---
    const handleDragStart = useCallback((e: React.DragEvent<HTMLDivElement>, index: number) => {
        dragItem.current = index;
        e.currentTarget.style.opacity = '0.5';
    }, []);

    const handleDragEnter = useCallback((_e: React.DragEvent<HTMLDivElement>, index: number) => {
        dragOverItem.current = index;
    }, []);

    const handleDrop = useCallback(() => {
        if (dragItem.current === null || dragOverItem.current === null || dragItem.current === dragOverItem.current) {
            return;
        }

        const currentTagsMap = new Map(listingData.image_tags.map(t => [t.index, t.tag]));

        const urlToTagMap = new Map<string, string>();
        images.forEach((img, index) => {
            const tag = currentTagsMap.get(index);
            if (tag) {
                urlToTagMap.set(img.previewUrl, tag);
            }
        });

        const reorderedImages = [...images];
        const draggedImage = reorderedImages.splice(dragItem.current, 1)[0];
        reorderedImages.splice(dragOverItem.current, 0, draggedImage);

        const newImageTags = reorderedImages.map((img, newIndex) => {
            const tag = urlToTagMap.get(img.previewUrl) || 'other';
            return { index: newIndex, tag: tag as PropertyImageTag };
        });

        setImages(reorderedImages);
        setListingData(prev => ({ ...prev, image_tags: newImageTags }));

    }, [images, listingData.image_tags]);


    const handleDragEnd = useCallback((e: React.DragEvent<HTMLDivElement>) => {
        e.currentTarget.style.opacity = '1';
        dragItem.current = null;
        dragOverItem.current = null;
    }, []);


    // --- Unfinished listing drafts ---
    // A new listing (not an edit or an imported prefill) is autosaved on this
    // device while the seller works on it and restored when they come back,
    // for up to LISTING_DRAFT_TTL_MS (3 days).
    const draftStorageKey = !propertyToEdit && !prefill && currentUser?.id
        ? draftKey(currentUser.id, initialListingType)
        : null;
    // Saving starts only after any stored draft was restored, so an empty form
    // never overwrites it on first render
    const [draftReady, setDraftReady] = useState(false);
    const [restoredDraft, setRestoredDraft] = useState<{ savedAt: number; expiresAt: number } | null>(null);
    const draftDoneRef = useRef(false);

    useEffect(() => {
        if (!draftStorageKey) return;
        let cancelled = false;
        setDraftReady(false);
        loadListingDraft(draftStorageKey).then(draft => {
            if (cancelled) return;
            if (draft) {
                setListingData({ ...initialListingData, ...draft.listingData });
                setImages(draft.images.map(fromStoredImage));
                setFloorplans(draft.floorplans.map(fromStoredFloorplan));
                setTourRooms(draft.tourRooms ?? []);
                setSelectedCountry(draft.selectedCountry || '');
                setSelectedCity(draft.selectedCity || '');
                const country = BALKAN_LOCATIONS.find(c => c.name === draft.selectedCountry);
                if (country) setAvailableCities(country.cities);
                if (draft.selectedRole) setSelectedRole(draft.selectedRole as UserRole);
                setMode(draft.mode || 'manual');
                setStep(draft.step === 'init' ? 'init' : 'form');
                setRestoredDraft({ savedAt: draft.savedAt, expiresAt: draft.savedAt + LISTING_DRAFT_TTL_MS });
            }
            setDraftReady(true);
        });
        return () => { cancelled = true; };
    }, [draftStorageKey]);

    const buildDraft = (): ListingDraft => ({
        savedAt: Date.now(),
        listingData,
        images: images.map(toStoredImage).filter((i): i is StoredImage => i !== null),
        floorplans: floorplans
            .map(fp => { const stored = toStoredImage(fp); return stored ? { ...stored, label: fp.label } : null; })
            .filter((f): f is StoredImage & { label: string } => f !== null),
        tourRooms: tour.rooms,
        selectedCountry,
        selectedCity,
        selectedRole,
        mode,
        step: step === 'init' ? 'init' : 'form',
    });
    const latestDraftRef = useRef<() => ListingDraft>(buildDraft);
    latestDraftRef.current = buildDraft;

    const persistDraft = useCallback(() => {
        if (!draftStorageKey || draftDoneRef.current) return;
        const draft = latestDraftRef.current();
        if (draftHasContent(draft)) {
            saveListingDraft(draftStorageKey, draft);
        } else {
            clearListingDraft(draftStorageKey);
        }
    }, [draftStorageKey]);

    // Autosave shortly after each change while the seller is filling the form
    useEffect(() => {
        if (!draftStorageKey || !draftReady || draftDoneRef.current) return;
        if (step !== 'init' && step !== 'form' && step !== 'preview') return;
        const timeout = window.setTimeout(persistDraft, 800);
        return () => window.clearTimeout(timeout);
    }, [draftStorageKey, draftReady, persistDraft, step, listingData, images, floorplans, tour.rooms, selectedCountry, selectedCity, selectedRole, mode]);

    // Save right away when leaving the form (back button, navigation, closing the tab)
    useEffect(() => {
        if (!draftStorageKey || !draftReady) return;
        window.addEventListener('pagehide', persistDraft);
        return () => {
            window.removeEventListener('pagehide', persistDraft);
            persistDraft();
        };
    }, [draftStorageKey, draftReady, persistDraft]);

    // Once the listing is created the draft is done
    useEffect(() => {
        if (!draftStorageKey || step !== 'success') return;
        draftDoneRef.current = true;
        clearListingDraft(draftStorageKey);
    }, [step, draftStorageKey]);

    /** Throw away the restored draft and start with an empty form */
    const discardDraft = useCallback(() => {
        if (draftStorageKey) clearListingDraft(draftStorageKey);
        setRestoredDraft(null);
        setListingData({ ...initialListingData, listingType: initialListingType as ListingData['listingType'] });
        setImages([]);
        setFloorplans([]);
        setTourRooms([]);
        setSelectedCountry('');
        setSelectedCity('');
        setAvailableCities([]);
        setFieldErrors({});
        setMode('manual');
        setStep('init');
    }, [draftStorageKey, initialListingType]);

    const handleGenerate = async () => {
        if (images.length === 0) {
            setFieldErrors(prev => ({ ...prev, images: t('newListing:validation.imagesRequired', 'Please upload at least one image.') }));
            showError(t('validation:imagesRequired'), t('newListing:validation.imagesRequired'));
            return;
        }
        // Scroll to top and show generating modal
        scrollPageToTop();
        setIsGenerating(true);
        try {
            const allImageFiles = images.map(img => img.file).filter((f): f is File => f !== null);
            // Defensive cap: the backend rejects the whole multipart request if
            // it receives more files than it accepts.
            const imageFiles = allImageFiles.slice(0, MAX_IMAGES);
            if (imageFiles.length === 0) {
                if (images.some(img => img.previewUrl)) {
                    setIsGenerating(false);
                    setStep('form');
                    return;
                }
                showError(t('newListing:errors.noNewImages'), t('newListing:errors.noNewImagesMessage'));
                setIsGenerating(false);
                return;
            }

            // Build location context for AI if location info is available
            const locationContext: LocationContext | undefined =
                (selectedCountry || selectedCity || listingData.streetAddress)
                    ? {
                        country: selectedCountry || undefined,
                        city: selectedCity || undefined,
                        address: listingData.streetAddress || undefined,
                    }
                    : undefined;

            const result = await generateDescriptionFromImages(imageFiles, language, aiPropertyType, locationContext);

            const validTags = result.image_tags
                .filter(tagInfo => ALL_VALID_TAGS.includes(tagInfo.tag as PropertyImageTag))
                .map(tagInfo => ({
                    ...tagInfo,
                    tag: tagInfo.tag as PropertyImageTag,
                }));

            setListingData(prev => ({
                ...prev,
                bedrooms: result.bedrooms,
                bathrooms: result.bathrooms,
                livingRooms: result.living_rooms,
                sq_meters: result.sq_meters,
                year_built: result.year_built,
                parking_spots: result.parking_spots,
                specialFeatures: [...new Set([...result.amenities, ...result.key_features])],
                materials: result.materials,
                description: result.description,
                image_tags: validTags,
                propertyType: result.property_type,
                floorNumber: result.floor_number || 0,
                totalFloors: result.total_floors || 0,
            }));
            setIsGenerating(false);
            setStep('form');
            // Scroll to top after generation completes
            scrollPageToTop();
        } catch (e) {
            setIsGenerating(false);
            // 503: the AI service is off, or its monthly budget is spent.
            const { statusCode, details } = (e ?? {}) as { statusCode?: number; details?: { limit?: number; remaining?: number } };
            if (statusCode === 429) {
                // Too many requests, or this month's AI photos are used up; only the latter says how many are left.
                const photosLeft = typeof details?.limit === 'number'
                    ? `${t('newListing:errors.aiPhotosLeft', { remaining: details.remaining ?? 0, limit: details.limit, defaultValue: 'AI photos left this month: {{remaining}} of {{limit}}.' })} `
                    : '';
                showWarning(t('newListing:errors.aiLimitReached', 'AI Limit Reached'), `${photosLeft}${t('newListing:errors.continueManualEntry')}`);
            } else if (e instanceof Error && statusCode !== 503) {
                showWarning(t('newListing:errors.aiGenerationFailed'), `${e.message}. ${t('newListing:errors.continueManualEntry')}`);
            } else {
                showWarning(t('newListing:errors.aiTemporarilyUnavailable'), t('newListing:errors.continueManualEntry'));
            }
            // Allow user to continue with manual entry by going back to init
            setStep('init');
        }
    };

    const handleInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        const { name, value, type } = e.target;
        const isNumeric = type === 'number';
        setListingData(prev => {
            const updated: ListingData = {
                ...prev,
                [name]: isNumeric ? (value === '' ? '' : Number(value)) : value,
            };
            // Luxury villas can be listed for sale OR for rent. Keep whichever
            // market the user chose; only default the rent period to daily when
            // it's actually a rental (the villa booking flow is per-night).
            if (name === 'propertyType' && value === 'luxury-villa' && prev.listingType === 'rent') {
                updated.rentPeriod = 'daily';
            }
            return updated;
        });
    }, []);

    const handlePriceChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
        const rawValue = e.target.value;
        const numericString = rawValue.replace(/[^0-9]/g, '');
        const numberValue = numericString === '' ? 0 : Number(numericString);

        setListingData(prev => ({
            ...prev,
            price: numberValue
        }));
    }, []);

    const handleImageTagChange = useCallback((index: number, tag: string) => {
        setListingData(prev => {
            const newImageTags = [...prev.image_tags];
            const existingTagIndex = newImageTags.findIndex(t => t.index === index);
            if (existingTagIndex > -1) {
                newImageTags[existingTagIndex] = { ...newImageTags[existingTagIndex], tag };
            } else {
                newImageTags.push({ index, tag });
            }
            return { ...prev, image_tags: newImageTags };
        });
    }, []);

    // --- Validation ---

    /**
     * Collects every missing/invalid required field so they can all be
     * highlighted in red at once instead of one alert at a time.
     */
    const validateForm = useCallback((): FieldErrors => ({
        ...validateListing(
            { listingData, imageCount: images.length, selectedCountry, selectedCity },
            (key, fallback) => t(key, fallback ?? key),
        ),
        // Rooms still on their way would be missing from the listing.
        ...(tour.uploading ? { tourRooms: t('seller:createListing.virtualTour.rooms.uploading', 'Your 360° pictures are still uploading. Wait a moment, then publish.') } : {}),
    }), [selectedCountry, selectedCity, listingData, images.length, tour.uploading, t]);

    // Drop the red highlight from a field as soon as the user fixes it. Only
    // fields already flagged are re-checked, so nothing turns red while typing.
    useEffect(() => {
        setFieldErrors(prev => {
            const flagged = Object.keys(prev);
            if (flagged.length === 0) return prev;
            const current = validateForm();
            const next: FieldErrors = {};
            flagged.forEach(field => {
                if (current[field]) next[field] = current[field];
            });
            const unchanged = Object.keys(next).length === flagged.length
                && flagged.every(field => next[field] === prev[field]);
            return unchanged ? prev : next;
        });
    }, [validateForm]);

    /** Scrolls the first field in error into view and focuses it. */
    const focusFirstError = useCallback((errors: FieldErrors) => {
        const [firstField] = orderedErrorFields(errors);
        if (!firstField) return;
        // Wait for the fields to re-render in their error state before scrolling.
        window.requestAnimationFrame(() => {
            const anchor = document.getElementById(fieldAnchorId(firstField))
                || document.getElementById(firstField);
            if (!anchor) return;
            anchor.scrollIntoView({ behavior: 'smooth', block: 'center' });
            const focusable = anchor.matches('input, select, textarea')
                ? anchor
                : anchor.querySelector<HTMLElement>('input, select, textarea');
            focusable?.focus({ preventScroll: true });
        });
    }, []);

    /**
     * Runs validation, paints the offending fields red and surfaces a summary.
     * Returns true when the form is good to submit.
     */
    const runValidation = useCallback((): boolean => {
        const errors = validateForm();
        setFieldErrors(errors);
        if (Object.keys(errors).length === 0) return true;

        const messages = orderedErrorFields(errors).map(field => errors[field]);
        showError(
            t('validation:form.hasErrors', 'Please fix the errors before submitting'),
            messages.join(' • '),
        );
        // Errors are only visible on the form itself.
        setStep('form');
        focusFirstError(errors);
        return false;
    }, [validateForm, focusFirstError, showError, t]);

    // --- Preview Handlers ---
    const [previewProperty, setPreviewProperty] = useState<Property | null>(null);

    const handleGoToPreview = useCallback(() => {
        // Don't preview a listing that can't be published - highlight what's missing instead
        if (!runValidation()) return;

        // Build a temporary Property object from the form data for preview display
        const preview = buildPreviewProperty(
            listingData, images, floorplans, tour.rooms,
            selectedCountry, selectedCity, selectedRole,
            currentUser, propertyToEdit,
        );
        setPreviewProperty(preview);
        setStep('preview');
        scrollPageToTop();
    }, [runValidation, listingData, images, floorplans, tour.rooms, selectedCountry, selectedCity, selectedRole, currentUser, propertyToEdit]);

    const handleBackToForm = useCallback(() => {
        setStep('form');
        scrollPageToTop();
    }, []);

    // One send at a time: the lock is a ref so a double click lands on it
    // before React has re-rendered the button as disabled.
    const submitLockRef = useRef(false);
    const submitOnce = async (): Promise<void> => {
        if (submitLockRef.current) return;
        submitLockRef.current = true;
        try {
            await submitListing();
        } finally {
            submitLockRef.current = false;
        }
    };
    // For "Try again" in the error dialog: sends the form as it is by then
    const submitAgainRef = useRef(submitOnce);
    submitAgainRef.current = submitOnce;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        await submitOnce();
    };

    const submitListing = async () => {
        if (!currentUser) {
            showError(t('common:errors.authRequired'), t('newListing:errors.mustBeLoggedIn'));
            dispatch({ type: 'TOGGLE_AUTH_MODAL', payload: { isOpen: true, view: 'signup' } });
            return;
        }
        setIsSubmitting(true);

        // Validate everything at once so all missing fields turn red together
        if (!runValidation()) {
            setIsSubmitting(false);
            return;
        }

        if (listingData.lat === 0 || listingData.lng === 0) {
            showError(t('validation:locationRequired'), t('newListing:validation.selectValidCity'));
            setIsSubmitting(false);
            return;
        }

        // Optional auction: checked here so the reason shows next to its field.
        let auctionPayload: ListingAuction | null | undefined;
        if (auctionForm) {
            const checked = draftAuction(auctionForm, new Date(), propertyToEdit?.auction?.startsAt);
            if (checked.ok === false) {
                setAuctionError(checked.error);
                showError(
                    t('property:listingEvents.auctionCheckTitle', 'Check the auction details'),
                    t(checked.error.key, checked.error.defaultValue),
                );
                setIsSubmitting(false);
                return;
            }
            auctionPayload = checked.value;
        } else if (propertyToEdit?.auction) {
            auctionPayload = null; // switched off: remove it
        }

        try {
            // Step 1: Upload images to R2 before creating the property
            let imageUrls: PropertyImage[] = [];

            // Get all image files that need to be uploaded (new images with file objects)
            const imagesToUpload = images
                .map((img, index) => ({ img, index }))
                .filter(({ img }) => img.file !== null);

            // Log removed

            // Check if we have new images to upload
            if (imagesToUpload.length > 0) {
                try {
                    setIsUploading(true);
                    setUploadProgress(0);
                    // Log removed

                    // Extract just the files (already compressed from handleImageChange)
                    const imageFiles = imagesToUpload.map(({ img }) => img.file!);

                    // Calculate total size for progress tracking
                    const totalSize = imageFiles.reduce((sum, file) => sum + file.size, 0);
                    // Log removed

                    // Upload to R2 (without propertyId first — they're stored as drafts)
                    const uploadedImages = await api.uploadPropertyImages(imageFiles);

                    setUploadProgress(100);
                    setIsUploading(false);
                    // Log removed

                    // Map the uploaded photo URLs back to our image array with proper tags
                    let uploadIndex = 0;
                    imageUrls = images.map((img, index) => {
                        const tagInfo = listingData.image_tags.find(t => t.index === index);
                        const tag = (tagInfo?.tag as PropertyImageTag) || 'other';

                        if (img.file !== null) {
                            // This is a new image that was just uploaded
                            const uploaded = uploadedImages[uploadIndex++];
                            return {
                                url: uploaded.url,
                                publicId: uploaded.publicId,
                                tag,
                                ...(img.floorplanSpot ? { floorplanSpot: img.floorplanSpot } : {}),
                            };
                        } else {
                            // This is an existing image (when editing), keep the existing URL
                            return {
                                url: img.previewUrl,
                                tag,
                                ...(img.floorplanSpot ? { floorplanSpot: img.floorplanSpot } : {}),
                            };
                        }
                    });
                } catch (uploadError: any) {
                    // Error removed
                    showError(t('newListing:errors.uploadFailed'), t('newListing:errors.uploadFailedMessage', { error: uploadError.message || t('common:errors.unknown') }));
                    setIsSubmitting(false);
                    return;
                }
            } else if (images.length > 0) {
                // All images are existing (editing mode), just use the preview URLs
                // Log removed
                imageUrls = images.map((img, index) => {
                    const tagInfo = listingData.image_tags.find(t => t.index === index);
                    return {
                        url: img.previewUrl,
                        tag: (tagInfo?.tag as PropertyImageTag) || 'other',
                        ...(img.floorplanSpot ? { floorplanSpot: img.floorplanSpot } : {}),
                    };
                });
                // Log removed
            } else {
                // Warning removed
            }

            // Step 2: Upload any new floor plans to R2 (one request, in order)
            let floorplanLevels: FloorplanLevel[] = [];
            try {
                const newFiles = floorplans.filter(f => f.file).map(f => f.file!);
                const uploaded = newFiles.length > 0 ? await api.uploadPropertyImages(newFiles) : [];
                let next = 0;
                floorplanLevels = floorplans
                    .map((f, i) => ({
                        ...(f.file ? { url: uploaded[next]?.url ?? '', publicId: uploaded[next++]?.publicId } : { url: f.previewUrl, publicId: f.publicId }),
                        label: f.label.trim() || t('seller:createListing.floors.defaultLabel', 'Floor {{n}}', { n: i + 1 }),
                    }))
                    // A blob: preview that never uploaded must not be saved.
                    .filter(f => f.url && !f.url.startsWith('blob:'));
            } catch (floorplanError: unknown) {
                const errorMsg = floorplanError instanceof Error ? floorplanError.message : t('common:errors.unknown');
                showError(
                    t('newListing:errors.uploadFailed'),
                    t('newListing:floorplan.uploadFailedMessage', 'Failed to upload floor plan: {{error}}', { error: errorMsg })
                );
                setIsSubmitting(false);
                return;
            }
            const floorplanUrl = floorplanLevels[0]?.url;

            const { lat, lng } = listingData;

            // Use the address from Property Location (map search) - do not duplicate city/country
            const finalAddress = listingData.streetAddress.trim();

            // Calculate distances using Gemini AI (optional - won't block listing creation)
            // Skip calculation if editing and address hasn't changed
            let distances = {
                distanceToCenter: undefined as number | undefined,
                distanceToSea: undefined as number | undefined,
                distanceToSchool: undefined as number | undefined,
                distanceToHospital: undefined as number | undefined,
            };

            // Check if address has changed when editing
            const addressChanged = !propertyToEdit ||
                propertyToEdit.address !== finalAddress ||
                propertyToEdit.city !== selectedCity ||
                propertyToEdit.country !== selectedCountry ||
                Math.abs((propertyToEdit.lat || 0) - lat) > 0.0001 ||
                Math.abs((propertyToEdit.lng || 0) - lng) > 0.0001;

            if (addressChanged) {
                try {
                    // Log removed
                    const calculatedDistances = await calculatePropertyDistances(
                        finalAddress,
                        selectedCity,
                        selectedCountry,
                        lat,
                        lng
                    );
                    distances = {
                        distanceToCenter: calculatedDistances.distanceToCenter < 999 ? calculatedDistances.distanceToCenter : undefined,
                        distanceToSea: calculatedDistances.distanceToSea < 999 ? calculatedDistances.distanceToSea : undefined,
                        distanceToSchool: calculatedDistances.distanceToSchool < 999 ? calculatedDistances.distanceToSchool : undefined,
                        distanceToHospital: calculatedDistances.distanceToHospital < 999 ? calculatedDistances.distanceToHospital : undefined,
                    };
                    // Log removed
                } catch (error) {
                    // Warning removed
                    // Error removed
                    // Continue without distances - they will be undefined
                    // This is intentional - we don't want to block listing creation if Gemini API fails
                }
            } else {
                // Address hasn't changed, reuse existing distances
                // Log removed
                distances = {
                    distanceToCenter: propertyToEdit.distanceToCenter,
                    distanceToSea: propertyToEdit.distanceToSea,
                    distanceToSchool: propertyToEdit.distanceToSchool,
                    distanceToHospital: propertyToEdit.distanceToHospital,
                };
                // Log removed
            }

            // Log removed

            // The seller's answers to the previous type's questions do not
            // travel with a listing that has since been re-typed: the payload
            // is filtered by the same table the server filters by, so the two
            // sides cannot disagree about what a parking space carries.
            const newProperty = stripAttributesForType(
                listingData.propertyType,
    {
                    id: propertyToEdit ? propertyToEdit.id : `prop-${Date.now()}`,
                    propertyId: listingData.propertyId.trim() || undefined,
                    sellerId: currentUser.id,
                    listingType: listingData.listingType || 'sale',
                    status: propertyToEdit ? propertyToEdit.status : 'active',
                    title: listingData.title.trim() || undefined,
                    price: Number(listingData.price),
                    isNegotiable: listingData.isNegotiable || undefined,
                    address: finalAddress,
                    city: selectedCity,
                    country: selectedCountry,
                    beds: Number(listingData.bedrooms),
                    baths: Number(listingData.bathrooms),
                    livingRooms: Number(listingData.livingRooms),
                    kitchens: Number(listingData.kitchens),
                    diningRooms: Number(listingData.diningRooms),
                    toilets: Number(listingData.toilets),
                    storageRooms: Number(listingData.storageRooms),
                    offices: Number(listingData.offices),
                    openPlanArea: Number(listingData.openPlanArea),
                    landArea: Number(listingData.landArea),
                    buildingArea: Number(listingData.buildingArea),
                    grossArea: Number(listingData.grossArea),
                    netArea: Number(listingData.netArea),
                    parkingType: listingData.parkingType,
                    // See the matching comment in buildPreviewProperty above:
                    // a blank total-area box is backfilled from the type's own
                    // breakdown rather than submitted as a literal 0.
                    sqft: resolveTotalArea(areaFieldsOf(listingData)),
                    ...buildConstructionFields({
                        constructionStatus: listingData.constructionStatus,
                        expectedCompletionYear: listingData.expected_completion_year,
                        yearBuilt: listingData.year_built,
                    }),
                    parking: Number(listingData.parking_spots),
                    ...extraSpacesFrom(listingData),
                    spaceItems: spaceItemsPayload(listingData, spaceKindsForType(listingData.propertyType)),
                    description: listingData.description,
                    specialFeatures: listingData.specialFeatures,
                    materials: listingData.materials,
                    amenities: listingData.amenities,
                    tourUrl: listingData.tourUrl,
                    // Sent when empty too, so a link that was taken out goes.
                    virtualTour360Url: listingData.virtualTour360Url.trim(),
                    tourRooms: tour.rooms,
                    hasVirtualTour360: !!listingData.virtualTour360Url.trim() || tour.rooms.length > 0,
                    imageUrl: imageUrls.length > 0 ? imageUrls[0].url : '',
                    images: imageUrls,
                    lat: lat,
                    lng: lng,
                    seller: {
                        type: selectedRole === UserRole.AGENT ? 'agent' : 'private',
                        name: currentUser.name,
                        phone: currentUser.phone,
                        avatarUrl: currentUser.avatarUrl,
                        avatarOptions: currentUser.avatarOptions,
                        gender: currentUser.gender,
                    },
                    propertyType: listingData.propertyType,
                    floorNumber: Number(listingData.floorNumber) || undefined,
                    totalFloors: Number(listingData.totalFloors) || undefined,
                    floorplanUrl,
                    floorplans: floorplanLevels,
                    createdAt: propertyToEdit ? propertyToEdit.createdAt : Date.now(),
                    lastRenewed: Date.now(),
                    views: propertyToEdit?.views || 0,
                    saves: propertyToEdit?.saves || 0,
                    inquiries: propertyToEdit?.inquiries || 0,
                    // Dual-role system: Pass the selected role to backend
                    createdAsRole: selectedRole,
                    // Amenities - always send values (default to false if not set)
                    hasBalcony: balconyFlag(listingData.hasBalcony, listingData),
                    hasGarden: listingData.hasGarden ?? false,
                    hasElevator: listingData.hasElevator ?? false,
                    hasSecurity: listingData.hasSecurity ?? false,
                    hasAirConditioning: listingData.hasAirConditioning ?? false,
                    hasPool: listingData.hasPool ?? false,
                    petsAllowed: listingData.petsAllowed ?? false,
                    // Advanced property features
                    furnishing: listingData.furnishing !== 'any' ? listingData.furnishing : undefined,
                    heatingType: listingData.heatingType !== 'any' ? listingData.heatingType : undefined,
                    condition: listingData.condition !== 'any' ? listingData.condition : undefined,
                    viewType: listingData.viewType !== 'any' ? listingData.viewType : undefined,
                    energyRating: listingData.energyRating !== 'any' ? listingData.energyRating : undefined,
                    orientation: listingData.orientation !== 'any' ? listingData.orientation : undefined,
                    // Calculated distances
                    distanceToCenter: distances.distanceToCenter,
                    distanceToSea: distances.distanceToSea,
                    distanceToSchool: distances.distanceToSchool,
                    distanceToHospital: distances.distanceToHospital,
                    // Rental-specific fields (always included when listingType is 'rent')
                    ...(listingData.listingType === 'rent' ? {
                        rentPeriod: listingData.rentPeriod || 'monthly',
                        securityDeposit: Number(listingData.securityDeposit) || 0,
                        minimumLeaseDuration: Number(listingData.minimumLeaseDuration) || 1,
                        maximumLeaseDuration: Number(listingData.maximumLeaseDuration) || 12,
                        availableFrom: listingData.availableFrom ? new Date(listingData.availableFrom).getTime() : undefined,
                        utilitiesIncluded: listingData.utilitiesIncluded ?? false,
                        internetIncluded: listingData.internetIncluded ?? false,
                        tenantRequirements: listingData.tenantRequirements || [],
                        maxOccupants: Number(listingData.maxOccupants) || 1,
                    } : {}),
                    // Daily rental / luxury villa fields
                    ...(listingData.propertyType === 'luxury-villa' && listingData.listingType === 'rent' ? {
                        checkInTime: listingData.checkInTime || '14:00',
                        checkOutTime: listingData.checkOutTime || '11:00',
                        cleaningFee: Number(listingData.cleaningFee) || 0,
                        cancellationPolicy: listingData.cancellationPolicy || undefined,
                        breakfastIncluded: listingData.breakfastIncluded ?? false,
                        towelsIncluded: listingData.towelsIncluded ?? false,
                        parkingIncluded: listingData.parkingIncluded ?? false,
                    } : {}),
                    // Visit availability (for all listing types)
                    ...(listingData.visitAvailability.enabled ? {
                        visitAvailability: listingData.visitAvailability,
                    } : {}),
                    // Optional open houses — only sent with a new listing
                    ...(!propertyToEdit && openHouseDrafts.length > 0 ? { openHouses: openHouseDrafts } : {}),
                    // Optional auction: set, removed (null) or left alone (absent)
                    ...(auctionPayload !== undefined ? { auction: auctionPayload } : {}),
                },
            ) as Property;

            // Phone number is required to create or edit a listing
            if (!currentUser.phone || currentUser.phone.trim() === '') {
                showError(
                    t('seller:errors.phoneRequired', 'Phone number required'),
                    t('seller:errors.phoneRequiredMessage', 'Please add a mobile phone number in your Profile Settings before creating a listing.')
                );
                setIsSubmitting(false);
                return;
            }

            // Check if user has reached their listing limit before calling the backend
            if (!propertyToEdit) {
                const sub = currentUser.subscription;
                const tier = sub?.tier || 'free';
                // subscriptionPlan is returned at top level of user object
                const subscriptionPlan = (currentUser.subscriptionPlan || sub?.plan) as SubscriptionPlan | undefined;
                const isProTier = subscriptionPlan && (tier === 'pro' || tier === 'agency_agent' || tier === 'agency_owner');

                if (isProTier) {
                    // MONTHLY MODEL: compare listingsCreatedThisMonth against monthly allowance
                    const monthlyAllowance = sub?.listingsLimit || (subscriptionPlan && PLAN_LISTING_LIMITS[subscriptionPlan]) || 20;

                    // Check if month boundary has passed (mirror backend logic)
                    const monthResetDate = sub?.monthResetDate ? new Date(sub.monthResetDate as string) : undefined;
                    const now = new Date();
                    const isNewMonth = !monthResetDate ||
                        now.getMonth() !== monthResetDate.getMonth() ||
                        now.getFullYear() !== monthResetDate.getFullYear();

                    const createdThisMonth = isNewMonth ? 0 : (sub?.listingsCreatedThisMonth || 0);

                    if (createdThisMonth >= monthlyAllowance) {
                        dispatch({ type: 'SET_PENDING_PROPERTY', payload: newProperty });
                        dispatch({ type: 'TOGGLE_LISTING_LIMIT_WARNING', payload: true });
                        setIsSubmitting(false);
                        return;
                    }
                } else {
                    // FREE TIER: compare total active listings against the free limit
                    const freeLimit = sub?.listingsLimit || 3;
                    const activeCount = sub?.activeListingsCount || 0;

                    if (activeCount >= freeLimit) {
                        dispatch({ type: 'SET_PENDING_PROPERTY', payload: newProperty });
                        dispatch({ type: 'TOGGLE_LISTING_LIMIT_WARNING', payload: true });
                        setIsSubmitting(false);
                        return;
                    }
                }
            }

            if (propertyToEdit) {
                await updateListing(newProperty);
                // For edits, go directly to success
                setStep('success');
                scheduleDashboardRedirect();
            } else {
                // For new properties, check if user wants to promote
                if (wantToPromote) {
                    // Store property data and go to payment step WITHOUT creating listing yet
                    setPendingPropertyData(newProperty);
                    setStep('payment');
                } else {
                    // Create listing immediately without promotion
                    await notifyCreated(await createListing(newProperty));
                    if (currentUser.role === UserRole.BUYER) {
                        await updateUser({ role: UserRole.PRIVATE_SELLER });
                    }
                    setStep('success');
                    scheduleDashboardRedirect();
                }
            }
        } catch (err: any) {
            const errorCode = err.code;
            // A rejected field comes back as `errors: [{ field, message }]` next to
            // a flat "Validation failed". Showing only the latter told the seller
            // nothing about which field to fix, so spell the fields out.
            const fieldFailures: { field?: string; message?: string }[] =
                Array.isArray(err.details?.errors) ? err.details.errors : [];
            // A rejected open house date: say so next to the open house section too.
            if (fieldFailures.some(f => f.field === 'auction')) {
                setFieldErrors(prev => ({
                    ...prev,
                    auction: t('property:listingEvents.errors.auctionServer', "The auction details can't be saved as they are. Check them and publish again."),
                }));
            }
            if (fieldFailures.some(f => f.field === 'openHouses')) {
                setFieldErrors(prev => ({
                    ...prev,
                    openHouses: t('property:openHouse.errors.checkDates', "One of the open house dates can't be used. Change or remove it, then publish again."),
                }));
            }
            const tourRefused = t('seller:createListing.virtualTour.rooms.refused', 'The 360° pictures can’t be saved as they are. Remove the last ones, add them again, then publish.');
            if (fieldFailures.some(f => f.field === 'tourRooms')) setFieldErrors(prev => ({ ...prev, tourRooms: tourRefused }));
            const errorMessage = fieldFailures.length > 0
                ? fieldFailures
                    .map(({ field, message }) => (field === 'tourRooms' ? tourRefused : field ? `${field}: ${message}` : message))
                    .filter(Boolean)
                    .join('\n')
                : err.message || "Failed to submit listing.";

            // Handle specific backend error codes with professional dialogs
            const propertyToSave = {
                title: listingData.title,
                price: listingData.price,
                description: listingData.description,
                propertyType: listingData.propertyType,
                createdAsRole: selectedRole,
            };

            if (errorCode === 'MONTHLY_LISTING_LIMIT_REACHED') {
                // Pro user monthly limit — show count from backend error details
                const created = (err.details?.created ?? err.details?.monthlyAllowance) as number | undefined;
                const allowance = err.details?.monthlyAllowance as number | undefined;
                const limitMsg = created != null && allowance != null
                    ? t('seller:errors.monthlyLimitMessageWithCount', 'You\'ve used {{used}} of {{limit}} listings this month. Resets at the start of next month.', { used: created, limit: allowance })
                    : t('seller:errors.monthlyLimitMessage', 'You\'ve used all your listings this month. Resets at the start of next month.');
                showWarning(
                    t('seller:errors.monthlyLimitReached', 'Monthly Listing Limit Reached'),
                    limitMsg,
                    [
                        {
                            label: t('seller:actions.requestMoreListings', 'Request More Listings'),
                            onClick: () => {
                                const email = 'support@balkanestateai.com';
                                const subject = encodeURIComponent('Request for Additional Monthly Listings');
                                const body = encodeURIComponent(`Hello,\n\nI have reached my monthly listing limit and would like to request additional listings.\n\nPlease let me know about the cost and process.\n\nThank you.`);
                                window.location.href = `mailto:${email}?subject=${subject}&body=${body}`;
                            },
                            variant: 'primary',
                        },
                        {
                            label: t('seller:actions.viewMyListings', 'View My Listings'),
                            onClick: () => {
                                closeAlert();
                                navigate(paths.account());
                            },
                            variant: 'secondary',
                        },
                    ]
                );
            } else if (errorCode === 'FREE_LISTING_LIMIT_REACHED' || errorCode === 'LISTING_LIMIT_REACHED') {
                // Free tier — offer the plans
                dispatch({ type: 'SET_PENDING_PROPERTY', payload: propertyToSave as any });
                setPendingPropertyData(propertyToSave as any);

                showWarning(
                    t('seller:errors.freeListingLimitReached', 'Free Listing Limit Reached'),
                    t('seller:errors.freeListingLimitMessage', 'You have reached your free limit of 3 active listings. Subscribe to Pro for 30 active listings!'),
                    [
                        {
                            label: t('modals:listingLimit.viewPlans', 'View plans'),
                            onClick: () => navigate(paths.pricing()),
                            variant: 'primary',
                        },
                        {
                            label: t('seller:actions.saveDraft', 'Save as Draft'),
                            onClick: () => {
                                showInfo(
                                    t('seller:draft.savedTitle', 'Draft Saved'),
                                    t('seller:draft.savedMessage', 'Your listing has been saved. You can continue editing it later from your account.'),
                                    [{ label: t('common:actions.ok', 'OK'), onClick: () => {}, variant: 'primary' }]
                                );
                            },
                            variant: 'secondary',
                        },
                    ]
                );
            } else if (errorCode === 'PRO_LISTING_LIMIT_REACHED') {
                showError(
                    t('seller:errors.proListingLimitReached'),
                    errorMessage,
                    [
                        {
                            label: t('seller:actions.viewMyListings'),
                            onClick: () => {
                                navigate(paths.account());
                            },
                            variant: 'primary',
                        },
                        {
                            label: t('common:actions.close'),
                            onClick: () => {},
                            variant: 'secondary',
                        },
                    ]
                );
            } else if (errorCode === 'AGENT_PRO_REQUIRED') {
                showWarning(
                    t('seller:errors.proSubscriptionRequired'),
                    t('seller:errors.agentProRequiredMessage'),
                    [
                        {
                            label: t('seller:actions.subscribeToPro'),
                            onClick: () => navigate(paths.pricing()),
                            variant: 'primary',
                        },
                        {
                            label: t('common:actions.cancel'),
                            onClick: () => {},
                            variant: 'secondary',
                        },
                    ]
                );
            } else if (errorCode === 'PHONE_REQUIRED') {
                showError(
                    t('seller:errors.phoneRequired', 'Phone number required'),
                    t('seller:errors.phoneRequiredMessage', 'Please add a mobile phone number in your Profile Settings before creating a listing.'),
                    [
                        {
                            label: t('account:tabs.profileSettings', 'Profile Settings'),
                            onClick: () => navigate(paths.account()),
                            variant: 'primary',
                        },
                        {
                            label: t('common:actions.close'),
                            onClick: () => {},
                            variant: 'secondary',
                        },
                    ]
                );
            } else if (errorCode === 'IMAGES_REQUIRED') {
                // Server rejected a listing without photos - highlight the upload field
                const message = t('newListing:validation.imagesRequired', 'Please upload at least one image.');
                setFieldErrors(prev => ({ ...prev, images: message }));
                setStep('form');
                showError(t('validation:imagesRequired'), message);
                focusFirstError({ images: message });
            } else if (errorCode === 'BUYER_CANNOT_CREATE_LISTING') {
                showInfo(
                    t('seller:errors.switchRoleRequired'),
                    t('seller:errors.buyerCannotCreateListing'),
                    [
                        {
                            label: t('seller:actions.switchRole'),
                            onClick: () => {
                                // User can switch roles in their account
                                navigate(paths.account());
                            },
                            variant: 'primary',
                        },
                        {
                            label: t('common:actions.close'),
                            onClick: () => {},
                            variant: 'secondary',
                        },
                    ]
                );
            } else {
                // Generic error handling
                showError(
                    t('newListing:errors.failedToSubmit'),
                    errorMessage,
                    [
                        // Trying again does not help somebody who may not do this
                        ...(err.statusCode === 403 ? [] : [{
                            label: t('common:actions.tryAgain'),
                            onClick: () => { void submitAgainRef.current(); },
                            variant: 'primary' as const,
                        }]),
                        {
                            label: t('common:actions.close'),
                            onClick: () => {},
                            variant: 'secondary',
                        },
                    ]
                );
            }
        } finally {
            setIsSubmitting(false);
        }
    };

    // Handler for when promotion payment succeeds
    const handlePromotionPaymentSuccess = async (promotionData: { tier: string; duration: number; hasUrgent: boolean; couponCode?: string }) => {
        if (!pendingPropertyData || !currentUser) return;

        try {
            setIsSubmitting(true);
            // Create listing first
            const createdProperty = await createListing(pendingPropertyData);
            await notifyCreated(createdProperty);

            if (currentUser.role === UserRole.BUYER) {
                await updateUser({ role: UserRole.PRIVATE_SELLER });
            }

            // Now apply promotion to the created property
            await apiRequest('/promotions', {
                method: 'POST',
                body: {
                    propertyId: createdProperty.id,
                    promotionTier: promotionData.tier,
                    duration: promotionData.duration,
                    hasUrgentBadge: promotionData.hasUrgent,
                    couponCode: promotionData.couponCode,
                },
                requiresAuth: true,
            });

            setPendingPropertyData(null);
            setStep('success');
            scheduleDashboardRedirect();
        } catch (err) {
            // Error removed
            showError(t('newListing:errors.failedToCreate'), t('newListing:errors.failedToCreateMessage'));
            setStep('form');
        } finally {
            setIsSubmitting(false);
        }
    };

    // Handler for when user skips promotion or payment fails
    const handlePostWithoutPromotion = async () => {
        if (!pendingPropertyData || !currentUser) return;

        try {
            setIsSubmitting(true);
            await notifyCreated(await createListing(pendingPropertyData));

            if (currentUser.role === UserRole.BUYER) {
                await updateUser({ role: UserRole.PRIVATE_SELLER });
            }

            setPendingPropertyData(null);
            setStep('success');
            scheduleDashboardRedirect();
        } catch (err) {
            // Error removed
            showError(t('newListing:errors.failedToCreate'), t('newListing:errors.failedToCreateMessage'));
            setStep('form');
        } finally {
            setIsSubmitting(false);
        }
    };

    // Ask before leaving a new listing that has content (back button, links).
    // Sending, or a listing already created, lets the navigation through.
    const leaveBypassRef = useMemo(() => ({
        get current() { return draftDoneRef.current || submitLockRef.current; },
    }), []);
    const leaveGuard = {
        dirty: !!draftStorageKey && draftReady && (step === 'init' || step === 'form' || step === 'preview')
            && draftHasContent(buildDraft()),
        bypassRef: leaveBypassRef,
        onDiscard: () => {
            draftDoneRef.current = true;
            if (draftStorageKey) clearListingDraft(draftStorageKey);
        },
    };

    return {
        // State
        mode, setMode,
        step, setStep,
        images, setImages,
        setPhotoSpots,
        floorplans, removeFloorplan, renameFloorplan, replaceFloorplan,
        tour,
        openHouseDrafts, setOpenHouseDrafts,
        auctionForm, setAuctionForm, auctionError,
        listingData, setListingData,
        language, setLanguage,
        aiPropertyType, setAiPropertyType,
        isSubmitting,
        isGenerating,
        wantToPromote, setWantToPromote,
        pendingPropertyData,
        selectedRole, setSelectedRole,
        uploadProgress,
        isCompressing,
        isUploading,
        selectedCountry, selectedCity, availableCities,
        previewProperty,
        fieldErrors,
        restoredDraft, discardDraft,
        leaveGuard,
        // Computed
        getZoomLevel, cityData,
        // Handlers
        handleCountryChange, handleCityChange,
        handleMapLocationChange, handleMapAddressChange,
        handleImageChange, handleFloorplanImageChange,
        removeImage,
        handleDragStart, handleDragEnter, handleDragEnd, handleDrop,
        handleGenerate,
        handleInputChange, handlePriceChange, handleImageTagChange,
        handleListingTypeChange, handleVisitAvailabilityChange, handleVisitDayToggle,
        handleGoToPreview, handleBackToForm,
        handleSubmit,
        handlePromotionPaymentSuccess, handlePostWithoutPromotion,
        // Refs
        formContainerRef,
        // Context values needed by the wrapper
        currentUser, isAuthenticating, isLoadingUserData,
    };
};
