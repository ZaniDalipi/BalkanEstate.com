/**
 * Characterization of `useListingForm` before it is split (P3-B6e): what a
 * submit sends (sale, rent, daily villa), the uploads and the distances call,
 * the client-side listing limit, the backend error codes, the promotion
 * request, the seed from an existing listing and the AI description.
 */

import 'fake-indexeddb/auto';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import React from 'react';
import { renderHook, waitFor, act } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { Property } from '@/src/shared/types/models';
// The app-wide windows moved from AppContext into src/app/store/dialogsStore (AppContext
// split, step 5): their changes are recorded into the dispatch mock as the old actions.
import { resetDialogs } from '@/src/app/store/dialogsStore';
import { recordDialogActions } from '@/src/app/store/tests/recordDialogActions';

// Stable like the real `t`: the form re-checks flagged fields whenever `t` changes.
const translation = { t: (key: string) => key, i18n: { language: 'en' } };
vi.mock('react-i18next', () => ({
    useTranslation: () => translation,
    initReactI18next: { type: '3rdParty', init: () => {} },
}));

const generateDescriptionFromImages = vi.fn();
const calculatePropertyDistances = vi.fn();
vi.mock('@/src/infrastructure/ai/geminiService', () => ({
    generateDescriptionFromImages: (...a: unknown[]) => generateDescriptionFromImages(...a),
    calculatePropertyDistances: (...a: unknown[]) => calculatePropertyDistances(...a),
}));
vi.mock('browser-image-compression', () => ({ default: async (file: File) => file }));
const uploadPropertyImages = vi.fn();
vi.mock('@/src/features/properties', async (orig) => ({
    ...(await orig<object>()),
    uploadPropertyImages: (...a: unknown[]) => uploadPropertyImages(...a),
}));
const apiRequest = vi.fn();
vi.mock('@/src/infrastructure/api', async (orig) => ({
    ...(await orig<object>()),
    apiRequest: (...a: unknown[]) => apiRequest(...a),
}));
const navigate = vi.fn();
vi.mock('@/src/app/router/navigation', () => ({ navigate: (...a: unknown[]) => navigate(...a), goBack: vi.fn() }));

const dispatch = vi.fn();
const updateUser = vi.fn();
const createListing = vi.fn();
const updateListing = vi.fn();
const baseUser = {
    id: 'user-1', name: 'Ana', phone: '+38344111222', role: 'private_seller',
    subscription: { tier: 'free', listingsLimit: 3, activeListingsCount: 0 },
};
const appState: Record<string, unknown> = {};
vi.mock('@/src/app/providers/AppContext', () => ({
    useAppContext: () => ({ state: appState, dispatch, updateUser, createListing, updateListing }),
}));
const alerts = { showError: vi.fn(), showWarning: vi.fn(), showSuccess: vi.fn(), showInfo: vi.fn(), closeAlert: vi.fn() };
vi.mock('@/src/app/providers/AlertContext', () => ({ useAlert: () => alerts }));

const { useListingForm } = await import('@/src/features/seller/presentation/hooks/useListingForm');

const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>
);

/** Fields stamped with the clock, blanked so the snapshot is stable. */
const unclocked = (p: Property) => ({ ...p, id: String(p.id).replace(/\d+$/, 'N'), lastRenewed: 'now', createdAt: p.createdAt && p.createdAt > 1_750_000_000_000 ? 'now' : p.createdAt });
const DESCRIPTION = 'Bright family house with a garden, two floors, a quiet street and a view of the hills.';

const house = (over: Partial<Property> = {}): Property => ({
    id: 'p1', sellerId: 'user-1', status: 'active', listingType: 'sale', propertyType: 'house',
    title: 'Garden house', price: 180000, address: 'Rr. Agim Ramadani 5', city: 'Prishtina', country: 'Kosovo',
    lat: 42.66, lng: 21.16, beds: 3, baths: 2, livingRooms: 1, sqft: 140, yearBuilt: 2015, parking: 1,
    totalFloors: 2, description: DESCRIPTION,
    images: [{ url: 'https://cdn/a.jpg', tag: 'exterior' }, { url: 'https://cdn/b.jpg', tag: 'kitchen' }],
    imageUrl: 'https://cdn/a.jpg', createdAt: 1_700_000_000_000, views: 4, saves: 2, inquiries: 1,
    hasElevator: false,
    ...over,
} as Property);

const submitEvent = { preventDefault: () => {} } as React.FormEvent;

/** A new listing started from an existing one (the prefill path: no drafts, no edit). */
const renderNew = (seed: Property, initialType: 'sale' | 'rent' = 'sale', onCreated = vi.fn()) => {
    const hook = renderHook(() => useListingForm(null, { property: seed, onCreated }, initialType), { wrapper });
    return { ...hook, onCreated };
};

const submit = async (result: { current: ReturnType<typeof useListingForm> }) => {
    await act(async () => { await result.current.handleSubmit(submitEvent); });
};

beforeEach(() => {
    Object.assign(appState, {
        currentUser: { ...baseUser, subscription: { ...baseUser.subscription } },
        properties: [], isPricingModalOpen: false, pendingProperty: null,
        isAuthenticating: false, isLoadingUserData: false,
    });
    [dispatch, updateUser, createListing, updateListing, uploadPropertyImages, calculatePropertyDistances,
        generateDescriptionFromImages, apiRequest, navigate, ...Object.values(alerts)].forEach(m => m.mockReset());
    createListing.mockImplementation(async (p: Property) => ({ ...p, id: 'created-1' }));
    calculatePropertyDistances.mockResolvedValue({ distanceToCenter: 1.2, distanceToSea: 999, distanceToSchool: 0.4, distanceToHospital: 2 });
    if (!URL.createObjectURL) (URL as unknown as { createObjectURL: () => string }).createObjectURL = () => 'blob:test';
});

describe('seeding the form', () => {
    it('loads an existing listing into the form fields, images and location', async () => {
        const existing = house({ floorplans: [{ url: 'https://cdn/f1.jpg', label: '' }] } as Partial<Property>);
        const { result } = renderHook(() => useListingForm(existing, null), { wrapper });
        await waitFor(() => expect(result.current.step).toBe('form'));
        expect(result.current.selectedCountry).toBe('Kosovo');
        expect(result.current.selectedCity).toBe('Prishtina');
        expect(result.current.availableCities.length).toBeGreaterThan(0);
        expect(result.current.images).toEqual([
            { file: null, previewUrl: 'https://cdn/a.jpg' },
            { file: null, previewUrl: 'https://cdn/b.jpg' },
        ]);
        expect(result.current.floorplans).toEqual([
            { file: null, previewUrl: 'https://cdn/f1.jpg', label: 'seller:createListing.floors.defaultLabel' },
        ]);
        expect(result.current.listingData).toMatchObject({
            title: 'Garden house', price: 180000, streetAddress: 'Rr. Agim Ramadani 5', bedrooms: 3,
            sq_meters: 140, year_built: 2015, propertyType: 'house', totalFloors: 2,
            image_tags: [{ index: 0, tag: 'exterior' }, { index: 1, tag: 'kitchen' }],
            furnishing: 'any', rentPeriod: 'monthly', maxOccupants: 1, checkInTime: '14:00',
            visitAvailability: { enabled: false, days: [1, 2, 3, 4, 5], startTime: '09:00', endTime: '18:00', slotDurationMinutes: 30, notes: '' },
        });
    });
});

describe('submitting a new sale listing', () => {
    it('sends the listing with distances below 999 km and existing photos, then shows success', async () => {
        const { result, onCreated } = renderNew(house());
        await waitFor(() => expect(result.current.step).toBe('form'));
        await submit(result);

        expect(alerts.showError).not.toHaveBeenCalled();
        expect(uploadPropertyImages).not.toHaveBeenCalled();
        expect(calculatePropertyDistances).toHaveBeenCalledWith('Rr. Agim Ramadani 5', 'Prishtina', 'Kosovo', 42.66, 21.16);
        expect(createListing).toHaveBeenCalledTimes(1);
        const sent = createListing.mock.calls[0][0];
        expect(unclocked(sent)).toMatchSnapshot();
        expect(sent.id).toMatch(/^prop-\d+$/);
        expect(sent).toMatchObject({
            sellerId: 'user-1', listingType: 'sale', status: 'active',
            images: [{ url: 'https://cdn/a.jpg', tag: 'exterior' }, { url: 'https://cdn/b.jpg', tag: 'kitchen' }],
            imageUrl: 'https://cdn/a.jpg', distanceToCenter: 1.2, distanceToSea: undefined,
            seller: { type: 'private', name: 'Ana', phone: '+38344111222' }, createdAsRole: 'private_seller',
        });
        expect(sent).not.toHaveProperty('rentPeriod');
        expect(onCreated).toHaveBeenCalledWith(expect.objectContaining({ id: 'created-1' }));
        expect(updateUser).not.toHaveBeenCalled();
        expect(result.current.step).toBe('success');
    });

    it('uploads new photos first, in order, keeping tags and existing URLs', async () => {
        uploadPropertyImages.mockResolvedValue([{ url: 'https://r2/new.webp', publicId: 'pub-new' }]);
        const { result } = renderNew(house());
        await waitFor(() => expect(result.current.step).toBe('form'));
        const file = new File(['x'], 'new.jpg', { type: 'image/jpeg' });
        act(() => result.current.setImages(prev => [{ file, previewUrl: 'blob:new' }, ...prev.slice(1)]));
        await submit(result);

        expect(uploadPropertyImages).toHaveBeenCalledTimes(1);
        expect(uploadPropertyImages).toHaveBeenCalledWith([file]);
        expect(createListing.mock.calls[0][0].images).toEqual([
            { url: 'https://r2/new.webp', publicId: 'pub-new', tag: 'exterior' },
            { url: 'https://cdn/b.jpg', tag: 'kitchen' },
        ]);
    });

    it('stops with an upload error when the photo upload fails', async () => {
        uploadPropertyImages.mockRejectedValue(new Error('network down'));
        const { result } = renderNew(house());
        await waitFor(() => expect(result.current.step).toBe('form'));
        act(() => result.current.setImages(prev => [{ file: new File(['x'], 'n.jpg'), previewUrl: 'blob:n' }, ...prev]));
        await submit(result);
        expect(alerts.showError).toHaveBeenCalledWith('newListing:errors.uploadFailed', 'newListing:errors.uploadFailedMessage');
        expect(createListing).not.toHaveBeenCalled();
        expect(result.current.isSubmitting).toBe(false);
    });

    it('uploads new floor plans in one request and drops unsent blob previews', async () => {
        uploadPropertyImages.mockResolvedValue([{ url: 'https://r2/plan.webp' }]);
        const { result } = renderNew(house({ floorplans: [{ url: 'https://cdn/f1.jpg', label: 'Ground' }] } as Partial<Property>));
        await waitFor(() => expect(result.current.floorplans).toHaveLength(1));
        const plan = new File(['p'], 'plan.png', { type: 'image/png' });
        await act(async () => {
            await result.current.replaceFloorplan(0, { target: { files: [plan], value: '' } } as unknown as React.ChangeEvent<HTMLInputElement>);
        });
        await waitFor(() => expect(result.current.floorplans[0].file).toBeTruthy());
        await submit(result);
        expect(uploadPropertyImages).toHaveBeenCalledTimes(1);
        const sent = createListing.mock.calls[0][0];
        expect(sent.floorplans).toEqual([{ url: 'https://r2/plan.webp', label: 'Ground' }]);
        expect(sent.floorplanUrl).toBe('https://r2/plan.webp');
    });

    it('a buyer posting becomes a private seller', async () => {
        (appState.currentUser as Record<string, unknown>).role = 'buyer';
        const { result } = renderNew(house());
        await waitFor(() => expect(result.current.step).toBe('form'));
        await submit(result);
        expect(createListing.mock.calls[0][0].createdAsRole).toBe('private_seller');
        expect(updateUser).toHaveBeenCalledWith({ role: 'private_seller' });
    });

    it('keeps going without distances when the distance service fails', async () => {
        calculatePropertyDistances.mockRejectedValue(new Error('ai down'));
        const { result } = renderNew(house());
        await waitFor(() => expect(result.current.step).toBe('form'));
        await submit(result);
        expect(createListing.mock.calls[0][0]).toMatchObject({ distanceToCenter: undefined, distanceToSchool: undefined });
        expect(result.current.step).toBe('success');
    });
});

describe('rent and daily villa payloads', () => {
    it('adds the rental terms to a monthly rental', async () => {
        const { result } = renderNew(house({
            listingType: 'rent', price: 600, securityDeposit: 1200, availableFrom: Date.UTC(2027, 0, 15),
            tenantRequirements: ['no smokers'], maxOccupants: 4, utilitiesIncluded: true,
        } as Partial<Property>), 'rent');
        await waitFor(() => expect(result.current.step).toBe('form'));
        await submit(result);
        const sent = createListing.mock.calls[0][0];
        expect(sent).toMatchObject({
            listingType: 'rent', rentPeriod: 'monthly', securityDeposit: 1200, minimumLeaseDuration: 1,
            maximumLeaseDuration: 12, availableFrom: Date.UTC(2027, 0, 15), utilitiesIncluded: true,
            internetIncluded: false, tenantRequirements: ['no smokers'], maxOccupants: 4,
        });
        expect(sent).not.toHaveProperty('checkInTime');
    });

    it('adds the stay terms to a luxury villa for rent', async () => {
        const { result } = renderNew(house({
            propertyType: 'luxury-villa', listingType: 'rent', rentPeriod: 'daily', price: 350,
            cleaningFee: 80, cancellationPolicy: 'moderate', breakfastIncluded: true,
        } as Partial<Property>), 'rent');
        await waitFor(() => expect(result.current.step).toBe('form'));
        await submit(result);
        expect(createListing.mock.calls[0][0]).toMatchObject({
            propertyType: 'luxury-villa', rentPeriod: 'daily', checkInTime: '14:00', checkOutTime: '11:00',
            cleaningFee: 80, cancellationPolicy: 'moderate', breakfastIncluded: true, towelsIncluded: false,
            parkingIncluded: false,
        });
    });

    it('sends the visit times only when visits are switched on', async () => {
        const visits = { enabled: true, days: [6], startTime: '10:00', endTime: '12:00', slotDurationMinutes: 60, notes: 'ring twice' };
        const { result } = renderNew(house({ visitAvailability: visits } as Partial<Property>));
        await waitFor(() => expect(result.current.step).toBe('form'));
        await submit(result);
        expect(createListing.mock.calls[0][0].visitAvailability).toEqual(visits);
    });
});

describe('editing', () => {
    it('updates in place, keeps the counters and reuses distances when the address is unchanged', async () => {
        const existing = house({ distanceToCenter: 3, distanceToSea: 40, distanceToSchool: 1, distanceToHospital: 5 } as Partial<Property>);
        const { result } = renderHook(() => useListingForm(existing, null), { wrapper });
        await waitFor(() => expect(result.current.step).toBe('form'));
        await submit(result);
        expect(calculatePropertyDistances).not.toHaveBeenCalled();
        expect(createListing).not.toHaveBeenCalled();
        expect(updateListing).toHaveBeenCalledTimes(1);
        expect(updateListing.mock.calls[0][0]).toMatchObject({
            id: 'p1', status: 'active', createdAt: 1_700_000_000_000, views: 4, saves: 2, inquiries: 1,
            distanceToCenter: 3, distanceToSea: 40, distanceToSchool: 1, distanceToHospital: 5,
        });
        expect(result.current.step).toBe('success');
    });

    it('recalculates distances when the pin moved', async () => {
        const existing = house();
        const { result } = renderHook(() => useListingForm(existing, null), { wrapper });
        await waitFor(() => expect(result.current.step).toBe('form'));
        act(() => result.current.handleMapLocationChange(42.70, 21.16));
        await submit(result);
        expect(calculatePropertyDistances).toHaveBeenCalledWith('Rr. Agim Ramadani 5', 'Prishtina', 'Kosovo', 42.70, 21.16);
    });

    it('skips the listing limit when editing', async () => {
        (appState.currentUser as { subscription: Record<string, unknown> }).subscription.activeListingsCount = 9;
        const existing = house();
        const { result } = renderHook(() => useListingForm(existing, null), { wrapper });
        await waitFor(() => expect(result.current.step).toBe('form'));
        await submit(result);
        expect(updateListing).toHaveBeenCalled();
        expect(dispatch).not.toHaveBeenCalledWith({ type: 'TOGGLE_LISTING_LIMIT_WARNING', payload: true });
    });
});

describe('checks before sending', () => {
    it('asks a signed-out visitor to sign up', async () => {
        appState.currentUser = null;
        const { result } = renderNew(house());
        await waitFor(() => expect(result.current.step).toBe('form'));
        await submit(result);
        expect(alerts.showError).toHaveBeenCalledWith('common:errors.authRequired', 'newListing:errors.mustBeLoggedIn');
        expect(dispatch).toHaveBeenCalledWith({ type: 'TOGGLE_AUTH_MODAL', payload: { isOpen: true, view: 'signup' } });
    });

    it('paints the missing fields and sends nothing', async () => {
        const { result } = renderNew(house({ title: '', description: 'short' }));
        await waitFor(() => expect(result.current.step).toBe('form'));
        await submit(result);
        expect(Object.keys(result.current.fieldErrors).sort()).toEqual(['description', 'title']);
        expect(alerts.showError).toHaveBeenCalledWith('validation:form.hasErrors', expect.any(String));
        expect(createListing).not.toHaveBeenCalled();
    });

    it('requires a phone number', async () => {
        (appState.currentUser as Record<string, unknown>).phone = ' ';
        const { result } = renderNew(house());
        await waitFor(() => expect(result.current.step).toBe('form'));
        await submit(result);
        expect(alerts.showError).toHaveBeenCalledWith('seller:errors.phoneRequired', 'seller:errors.phoneRequiredMessage');
        expect(createListing).not.toHaveBeenCalled();
    });

    it('a free seller at the limit gets the limit warning with the listing kept aside', async () => {
        (appState.currentUser as { subscription: Record<string, unknown> }).subscription.activeListingsCount = 3;
        const { result } = renderNew(house());
        await waitFor(() => expect(result.current.step).toBe('form'));
        await submit(result);
        expect(dispatch).toHaveBeenCalledWith({ type: 'SET_PENDING_PROPERTY', payload: expect.objectContaining({ title: 'Garden house' }) });
        expect(dispatch).toHaveBeenCalledWith({ type: 'TOGGLE_LISTING_LIMIT_WARNING', payload: true });
        expect(createListing).not.toHaveBeenCalled();
    });

    it('a pro seller is counted per month, and a new month starts from zero', async () => {
        const thisMonth = new Date().toISOString();
        Object.assign(appState.currentUser as object, {
            subscriptionPlan: 'pro_monthly',
            subscription: { tier: 'pro', listingsLimit: 2, listingsCreatedThisMonth: 2, monthResetDate: thisMonth },
        });
        const first = renderNew(house());
        await waitFor(() => expect(first.result.current.step).toBe('form'));
        await submit(first.result);
        expect(dispatch).toHaveBeenCalledWith({ type: 'TOGGLE_LISTING_LIMIT_WARNING', payload: true });
        expect(createListing).not.toHaveBeenCalled();
        first.unmount();

        (appState.currentUser as { subscription: Record<string, unknown> }).subscription.monthResetDate = '2001-01-01T00:00:00.000Z';
        const second = renderNew(house());
        await waitFor(() => expect(second.result.current.step).toBe('form'));
        await submit(second.result);
        expect(createListing).toHaveBeenCalledTimes(1);
    });
});

describe('backend refusals', () => {
    const refuse = async (err: object) => {
        createListing.mockRejectedValue(Object.assign(new Error((err as { message?: string }).message ?? 'Request failed'), err));
        const { result } = renderNew(house());
        await waitFor(() => expect(result.current.step).toBe('form'));
        await submit(result);
        return result;
    };

    it('monthly limit: warns with the counts', async () => {
        await refuse({ code: 'MONTHLY_LISTING_LIMIT_REACHED', details: { created: 20, monthlyAllowance: 20 } });
        expect(alerts.showWarning).toHaveBeenCalledWith(
            'seller:errors.monthlyLimitReached', 'seller:errors.monthlyLimitMessageWithCount', expect.any(Array));
    });

    it('free limit: keeps the listing aside and offers the game', async () => {
        await refuse({ code: 'FREE_LISTING_LIMIT_REACHED' });
        expect(dispatch).toHaveBeenCalledWith({ type: 'SET_PENDING_PROPERTY', payload: {
            title: 'Garden house', price: 180000, description: DESCRIPTION, propertyType: 'house', createdAsRole: 'private_seller',
        } });
        const [title, , actions] = alerts.showWarning.mock.calls[0];
        expect(title).toBe('seller:errors.freeListingLimitReached');
        actions[0].onClick();
        expect(dispatch).toHaveBeenCalledWith({ type: 'TOGGLE_LISTING_LIMIT_WARNING', payload: true });
    });

    it.each([
        ['PRO_LISTING_LIMIT_REACHED', 'showError', 'seller:errors.proListingLimitReached'],
        ['AGENT_PRO_REQUIRED', 'showWarning', 'seller:errors.proSubscriptionRequired'],
        ['PHONE_REQUIRED', 'showError', 'seller:errors.phoneRequired'],
        ['BUYER_CANNOT_CREATE_LISTING', 'showInfo', 'seller:errors.switchRoleRequired'],
    ] as const)('%s → %s', async (code, kind, title) => {
        await refuse({ code });
        expect(alerts[kind]).toHaveBeenCalledWith(title, expect.any(String), expect.any(Array));
    });

    it('images required: flags the photos field and returns to the form', async () => {
        const result = await refuse({ code: 'IMAGES_REQUIRED' });
        expect(result.current.fieldErrors.images).toBe('newListing:validation.imagesRequired');
        expect(result.current.step).toBe('form');
    });

    it('field failures: names the fields and flags the auction and open houses', async () => {
        const result = await refuse({ details: { errors: [
            { field: 'auction', message: 'bad start' }, { field: 'openHouses', message: 'past date' }, { message: 'other' },
        ] } });
        expect(alerts.showError).toHaveBeenCalledWith('newListing:errors.failedToSubmit', 'auction: bad start\nopenHouses: past date\nother', expect.any(Array));
        expect(result.current.fieldErrors.auction).toBe('property:listingEvents.errors.auctionServer');
        expect(result.current.fieldErrors.openHouses).toBe('property:openHouse.errors.checkDates');
    });

    it('anything else: the generic failure with the message', async () => {
        await refuse({ message: 'Server exploded' });
        expect(alerts.showError).toHaveBeenCalledWith('newListing:errors.failedToSubmit', 'Server exploded', expect.any(Array));
    });
});

describe('promotion', () => {
    it('holds the listing for payment, then creates it and buys the promotion', async () => {
        apiRequest.mockResolvedValue({});
        const { result } = renderNew(house());
        await waitFor(() => expect(result.current.step).toBe('form'));
        act(() => result.current.setWantToPromote(true));
        await submit(result);
        expect(createListing).not.toHaveBeenCalled();
        expect(result.current.step).toBe('payment');
        expect(result.current.pendingPropertyData).toMatchObject({ title: 'Garden house' });

        await act(async () => {
            await result.current.handlePromotionPaymentSuccess({ tier: 'featured', duration: 14, hasUrgent: true, couponCode: 'SPRING' });
        });
        expect(createListing).toHaveBeenCalledTimes(1);
        expect(apiRequest).toHaveBeenCalledWith('/promotions', {
            method: 'POST',
            body: { propertyId: 'created-1', promotionTier: 'featured', duration: 14, hasUrgentBadge: true, couponCode: 'SPRING' },
            requiresAuth: true,
        });
        expect(result.current.pendingPropertyData).toBeNull();
        expect(result.current.step).toBe('success');
    });

    it('can post without the promotion', async () => {
        const { result } = renderNew(house());
        await waitFor(() => expect(result.current.step).toBe('form'));
        act(() => result.current.setWantToPromote(true));
        await submit(result);
        await act(async () => { await result.current.handlePostWithoutPromotion(); });
        expect(createListing).toHaveBeenCalledTimes(1);
        expect(apiRequest).not.toHaveBeenCalled();
        expect(result.current.step).toBe('success');
    });

    it('returns to the form when creating fails after payment', async () => {
        const { result } = renderNew(house());
        await waitFor(() => expect(result.current.step).toBe('form'));
        act(() => result.current.setWantToPromote(true));
        await submit(result);
        createListing.mockRejectedValue(new Error('boom'));
        await act(async () => { await result.current.handlePromotionPaymentSuccess({ tier: 'featured', duration: 7, hasUrgent: false }); });
        expect(alerts.showError).toHaveBeenCalledWith('newListing:errors.failedToCreate', 'newListing:errors.failedToCreateMessage');
        expect(result.current.step).toBe('form');
    });
});

describe('AI description', () => {
    it('needs a photo first', async () => {
        const { result } = renderHook(() => useListingForm(null, null), { wrapper });
        await act(async () => { await result.current.handleGenerate(); });
        expect(result.current.fieldErrors.images).toBe('newListing:validation.imagesRequired');
        expect(generateDescriptionFromImages).not.toHaveBeenCalled();
    });

    it('fills the form from the photos, keeping only known tags', async () => {
        generateDescriptionFromImages.mockResolvedValue({
            bedrooms: 2, bathrooms: 1, living_rooms: 1, sq_meters: 75, year_built: 2010, parking_spots: 0,
            amenities: ['balcony'], key_features: ['balcony', 'view'], materials: ['brick'], description: 'A flat.',
            image_tags: [{ index: 0, tag: 'kitchen' }, { index: 1, tag: 'spaceship' }],
            property_type: 'apartment', floor_number: 3, total_floors: 6,
        });
        const { result } = renderHook(() => useListingForm(null, null), { wrapper });
        const file = new File(['x'], 'a.jpg', { type: 'image/jpeg' });
        act(() => {
            result.current.setImages([{ file, previewUrl: 'blob:a' }]);
            result.current.handleCountryChange({ target: { value: 'Kosovo' } } as React.ChangeEvent<HTMLSelectElement>);
        });
        await act(async () => { await result.current.handleGenerate(); });
        expect(generateDescriptionFromImages).toHaveBeenCalledWith([file], 'English', 'house', { country: 'Kosovo', city: undefined, address: undefined });
        expect(result.current.listingData).toMatchObject({
            bedrooms: 2, sq_meters: 75, specialFeatures: ['balcony', 'view'], description: 'A flat.',
            image_tags: [{ index: 0, tag: 'kitchen' }], propertyType: 'apartment', floorNumber: 3, totalFloors: 6,
        });
        expect(result.current.step).toBe('form');
    });

    it('falls back to manual entry when the AI fails', async () => {
        generateDescriptionFromImages.mockRejectedValue(new Error('quota'));
        const { result } = renderHook(() => useListingForm(null, null), { wrapper });
        act(() => result.current.setImages([{ file: new File(['x'], 'a.jpg'), previewUrl: 'blob:a' }]));
        await act(async () => { await result.current.handleGenerate(); });
        expect(alerts.showWarning).toHaveBeenCalledWith('newListing:errors.aiGenerationFailed', 'quota. newListing:errors.continueManualEntry');
        expect(result.current.step).toBe('init');
        expect(result.current.isGenerating).toBe(false);
    });
});

describe('location handlers', () => {
    it('a city sets the pin and the address; a new country clears the pin', async () => {
        const { result } = renderHook(() => useListingForm(null, null), { wrapper });
        act(() => result.current.handleCountryChange({ target: { value: 'Kosovo' } } as React.ChangeEvent<HTMLSelectElement>));
        act(() => result.current.handleCityChange({ target: { value: 'Prizren' } } as React.ChangeEvent<HTMLSelectElement>));
        expect(result.current.listingData).toMatchObject({ lat: 42.2139, lng: 20.7397, streetAddress: 'Prizren, Kosovo' });
        expect(result.current.getZoomLevel).toBe(16);
        expect(result.current.cityData).toMatchObject({ name: 'Prizren' });
        act(() => result.current.handleCountryChange({ target: { value: 'Kosovo' } } as React.ChangeEvent<HTMLSelectElement>));
        expect(result.current.selectedCity).toBe('');
        expect(result.current.listingData).toMatchObject({ lat: 0, lng: 0 });
    });

    it('the price box keeps digits only', async () => {
        const { result } = renderHook(() => useListingForm(null, null), { wrapper });
        act(() => result.current.handlePriceChange({ target: { value: '€ 125.000' } } as React.ChangeEvent<HTMLInputElement>));
        expect(result.current.listingData.price).toBe(125000);
    });
});

beforeEach(() => {
  resetDialogs();
  recordDialogActions(dispatch);
});
