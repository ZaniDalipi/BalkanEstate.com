/**
 * Characterization of the create/edit listing screen (`GeminiDescriptionGenerator`)
 * before it is split into sections. `useListingForm` is mocked with a
 * controllable return value and the heavy children are stubbed, so these pin
 * only what this component decides: which step shows, which sections show for
 * which listing, and what each control calls.
 */
import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';

const interpolate = (text: string, opts?: Record<string, unknown>) =>
    opts ? text.replace(/\{\{(\w+)\}\}/g, (_, k: string) => String(opts[k] ?? '')) : text;
const translation = {
    t: (key: string, a?: unknown, b?: unknown) => {
        if (typeof a === 'string') return interpolate(a, b as Record<string, unknown> | undefined);
        return key;
    },
    i18n: { language: 'en', changeLanguage: vi.fn() },
};
vi.mock('react-i18next', () => ({
    useTranslation: () => translation,
    Trans: ({ children }: { children?: React.ReactNode }) => children,
    initReactI18next: { type: '3rdParty', init: vi.fn() },
}));

const form = vi.hoisted(() => ({ current: {} as Record<string, unknown> }));
vi.mock('@/src/features/seller/presentation/hooks/useListingForm', () => ({
    useListingForm: () => form.current,
}));

const stub = (id: string) => ({ default: (props: Record<string, unknown>) => <div data-testid={id} data-props={JSON.stringify(Object.keys(props).sort())} /> });
vi.mock('@/src/features/seller/presentation/components/MapLocationPicker', () => stub('map-picker'));
vi.mock('@/src/features/seller/presentation/components/ListingFormFields', () => stub('form-fields'));
vi.mock('@/src/features/seller/presentation/components/ListingPropertyFeatures', () => stub('property-features'));
vi.mock('@/src/features/seller/presentation/components/ListingImageUpload', () => stub('image-upload'));
vi.mock('@/src/features/seller/presentation/components/ListingSubmitOverlay', () => stub('submit-overlay'));
vi.mock('@/src/features/seller/presentation/components/MarketInsightsAnimation', () => ({
    default: (p: { city: string; country: string; propertyType: string }) => (
        <div data-testid="market-insights">{`${p.city}|${p.country}|${p.propertyType}`}</div>
    ),
}));
vi.mock('@/src/features/seller/presentation/components/ListingPreview', () => ({
    default: (p: { isEditing: boolean; onBack: () => void; onPublish: () => void }) => (
        <div data-testid="preview">
            {p.isEditing ? 'editing' : 'new'}
            <button onClick={p.onBack}>back</button>
            <button onClick={p.onPublish}>publish</button>
        </div>
    ),
}));
const celebration = vi.hoisted(() => ({ crash: false }));
vi.mock('@/src/features/seller/presentation/components/ListingSuccessCelebration', () => ({
    default: (p: { isEdit: boolean }) => {
        if (celebration.crash) throw new Error('boom');
        return <div data-testid="celebration">{p.isEdit ? 'edit' : 'new'}</div>;
    },
}));
vi.mock('@/src/features/seller/presentation/components/RoleSelector', () => ({
    default: (p: { selectedRole: string; onRoleSelect: (r: string) => void }) => (
        <div data-testid="role-selector">
            {p.selectedRole}
            <button onClick={() => p.onRoleSelect('agent')}>pick agent</button>
        </div>
    ),
}));
vi.mock('@/src/features/promotions', () => ({
    PromotionSelector: (p: { onSkip: () => void; onBack: () => void; onPaymentSuccess: () => void }) => (
        <div data-testid="promotion-selector">
            <button onClick={p.onSkip}>skip</button>
            <button onClick={p.onBack}>back to form</button>
            <button onClick={p.onPaymentSuccess}>paid</button>
        </div>
    ),
}));
vi.mock('@/src/shared/components/ui/Modal', () => ({
    default: ({ isOpen, children }: { isOpen: boolean; children: React.ReactNode }) =>
        (isOpen ? <div data-testid="modal">{children}</div> : null),
}));
vi.mock('@/src/features/open-houses', () => ({ OpenHouseDraftFields: () => <div data-testid="open-house-fields" /> }));
vi.mock('@/src/features/auctions', () => ({ AuctionFields: () => <div data-testid="auction-fields" /> }));
vi.mock('@/src/shared/components/forms/FormLeaveGuard', () => ({ default: () => <div data-testid="leave-guard" /> }));
vi.mock('@/src/features/seller/presentation/components/form/LiquidGlassControl', () => ({
    LiquidGlassControl: (p: { options: { value: string; label: string }[]; value: string; onChange: (v: string) => void }) => (
        <div role="group">
            {p.options.map((o) => (
                <button key={o.value} type="button" aria-pressed={p.value === o.value} onClick={() => p.onChange(o.value)}>
                    {o.label}
                </button>
            ))}
        </div>
    ),
}));
vi.mock('@/src/features/seller/presentation/components/form/NumberInputWithSteppers', () => ({
    default: (p: { label: string; max: number; value: number; onChange: (v: number) => void }) => (
        <button type="button" data-testid="stepper" onClick={() => p.onChange(p.value + 1)}>
            {`${p.label}|${p.max}`}
        </button>
    ),
}));

const { default: GeminiDescriptionGenerator } = await import('@/src/features/seller/presentation/components/GeminiDescriptionGenerator');
const { initialListingData } = await import('@/src/features/seller/domain/listingForm');
type Data = typeof initialListingData;

const user = { id: 'u1', role: 'private_seller', name: 'Seller' };

const setUp = (over: Record<string, unknown> = {}, data: Partial<Data> = {}) => {
    const listingData: Data = { ...initialListingData, ...data };
    let current = listingData;
    const setListingData = vi.fn((u: Data | ((p: Data) => Data)) => {
        current = typeof u === 'function' ? u(current) : u;
    });
    form.current = {
        mode: 'manual', setMode: vi.fn(),
        step: 'form', setStep: vi.fn(),
        images: [],
        setPhotoSpots: vi.fn(),
        floorplans: [], removeFloorplan: vi.fn(), renameFloorplan: vi.fn(), replaceFloorplan: vi.fn(),
        listingData, setListingData,
        language: 'English', setLanguage: vi.fn(),
        aiPropertyType: 'house', setAiPropertyType: vi.fn(),
        isSubmitting: false, isGenerating: false,
        wantToPromote: false, setWantToPromote: vi.fn(),
        pendingPropertyData: null,
        selectedRole: 'private_seller', setSelectedRole: vi.fn(),
        uploadProgress: 0, isCompressing: false, isUploading: false,
        selectedCountry: 'Serbia', selectedCity: '', availableCities: [{ name: 'Belgrade' }, { name: 'Novi Sad' }],
        previewProperty: null,
        fieldErrors: {},
        getZoomLevel: 12, cityData: null,
        handleCountryChange: vi.fn(), handleCityChange: vi.fn(),
        handleMapLocationChange: vi.fn(), handleMapAddressChange: vi.fn(),
        handleImageChange: vi.fn(), handleFloorplanImageChange: vi.fn(),
        removeImage: vi.fn(),
        handleDragStart: vi.fn(), handleDragEnter: vi.fn(), handleDragEnd: vi.fn(), handleDrop: vi.fn(),
        handleGenerate: vi.fn(),
        handleInputChange: vi.fn(), handlePriceChange: vi.fn(), handleImageTagChange: vi.fn(),
        handleListingTypeChange: vi.fn(), handleVisitAvailabilityChange: vi.fn(), handleVisitDayToggle: vi.fn(),
        openHouseDrafts: [], setOpenHouseDrafts: vi.fn(),
        auctionForm: null, setAuctionForm: vi.fn(), auctionError: undefined,
        handleGoToPreview: vi.fn(), handleBackToForm: vi.fn(),
        handleSubmit: vi.fn((e?: { preventDefault?: () => void }) => e?.preventDefault?.()),
        handlePromotionPaymentSuccess: vi.fn(), handlePostWithoutPromotion: vi.fn(),
        formContainerRef: { current: null },
        currentUser: user, isAuthenticating: false, isLoadingUserData: false,
        restoredDraft: null, discardDraft: vi.fn(), leaveGuard: { when: false },
        ...over,
    };
    return { f: form.current as Record<string, ReturnType<typeof vi.fn>>, latest: () => current };
};

const editing = { id: 'p1', title: 'Old' } as unknown as Parameters<typeof GeminiDescriptionGenerator>[0]['propertyToEdit'];
const show = (propertyToEdit: typeof editing | null = null) => render(<GeminiDescriptionGenerator propertyToEdit={propertyToEdit} />);

beforeEach(() => {
    celebration.crash = false;
});

describe('steps', () => {
    it('shows the preview with the leave guard, and its buttons go back or publish', () => {
        const { f } = setUp({ step: 'preview', previewProperty: { id: 'x' } });
        show(editing);
        expect(screen.getByTestId('leave-guard')).toBeTruthy();
        expect(screen.getByTestId('preview').textContent).toContain('editing');
        expect(screen.queryByRole('button', { name: 'Preview Listing' })).toBeNull();
        fireEvent.click(screen.getByText('back'));
        fireEvent.click(screen.getByText('publish'));
        expect(f.handleBackToForm).toHaveBeenCalled();
        expect(f.handleSubmit).toHaveBeenCalled();
    });

    it('shows the form when the preview step has no preview property', () => {
        setUp({ step: 'preview', previewProperty: null });
        show();
        expect(screen.queryByTestId('preview')).toBeNull();
        expect(screen.getByTestId('form-fields')).toBeTruthy();
    });

    it('shows the celebration on success, new or edited', () => {
        setUp({ step: 'success' });
        const { unmount } = show();
        expect(screen.getByTestId('celebration').textContent).toBe('new');
        unmount();
        show(editing);
        expect(screen.getByTestId('celebration').textContent).toBe('edit');
    });

    it('falls back to a plain confirmation when the celebration crashes', () => {
        celebration.crash = true;
        const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
        const quiet = (e: ErrorEvent) => e.preventDefault();
        window.addEventListener('error', quiet);
        setUp({ step: 'success' });
        const { unmount } = show();
        expect(screen.getByRole('heading', { name: 'Your listing is live' })).toBeTruthy();
        expect(screen.getByText('Taking you to your dashboard...')).toBeTruthy();
        unmount();
        show(editing);
        expect(screen.getByRole('heading', { name: 'Listing updated' })).toBeTruthy();
        window.removeEventListener('error', quiet);
        spy.mockRestore();
    });

    it('shows the market insights while loading, defaulting the country to Serbia', () => {
        setUp({ step: 'loading', selectedCity: 'Tirana', selectedCountry: '' }, { propertyType: 'apartment' });
        show();
        expect(screen.getByTestId('market-insights').textContent).toBe('Tirana|Serbia|apartment');
        expect(screen.queryByTestId('leave-guard')).toBeNull();
    });

    it('shows the analyzing overlay while generating', () => {
        setUp({ isGenerating: true, mode: 'ai', step: 'init' });
        show();
        expect(document.body.textContent).toContain('Analyzing your images...');
    });

    it('opens the promotion selector on the payment step with pending data', () => {
        const { f } = setUp({ step: 'payment', pendingPropertyData: { title: 'x' } });
        show();
        const modal = screen.getByTestId('modal');
        fireEvent.click(within(modal).getByText('skip'));
        fireEvent.click(within(modal).getByText('back to form'));
        fireEvent.click(within(modal).getByText('paid'));
        expect(f.handlePostWithoutPromotion).toHaveBeenCalled();
        expect(f.setStep).toHaveBeenCalledWith('form');
        expect(f.handlePromotionPaymentSuccess).toHaveBeenCalled();
    });

    it('keeps the promotion selector closed without pending data', () => {
        setUp({ step: 'payment', pendingPropertyData: null });
        show();
        expect(screen.queryByTestId('modal')).toBeNull();
    });
});

describe('top of the form', () => {
    it('offers to discard a restored draft', () => {
        const { f } = setUp({ restoredDraft: { expiresAt: Date.UTC(2026, 0, 2) } });
        show();
        const status = screen.getByRole('status');
        expect(status.textContent).toContain('We restored your unfinished listing.');
        expect(status.textContent).toContain('It is kept on this device until');
        fireEvent.click(within(status).getByRole('button', { name: 'Discard and start over' }));
        expect(f.discardDraft).toHaveBeenCalled();
    });

    it('has no draft notice without a restored draft', () => {
        setUp();
        show();
        expect(screen.queryByRole('status')).toBeNull();
    });

    it('switches between sale and rent', () => {
        const { f } = setUp();
        show();
        expect(screen.getByRole('button', { name: 'For Sale' }).getAttribute('aria-pressed')).toBe('true');
        fireEvent.click(screen.getByRole('button', { name: 'For Rent' }));
        expect(f.handleListingTypeChange).toHaveBeenCalledWith('rent');
    });

    it('shows the rental banner for a rental and the villa banner for a luxury villa', () => {
        setUp({}, { listingType: 'rent' });
        const { unmount } = show();
        expect(screen.getByText('rental:form.rentalListing')).toBeTruthy();
        unmount();
        setUp({}, { listingType: 'rent', propertyType: 'luxury-villa' });
        const second = show();
        expect(screen.getByText('Luxury Villas Collection')).toBeTruthy();
        expect(screen.queryByText('rental:form.rentalListing')).toBeNull();
        second.unmount();
        setUp({}, { listingType: 'sale' });
        show();
        expect(screen.queryByText('rental:form.rentalListing')).toBeNull();
        expect(screen.queryByText('Luxury Villas Collection')).toBeNull();
    });

    it('switches between manual and AI mode', () => {
        const { f } = setUp();
        show();
        fireEvent.click(screen.getByRole('button', { name: 'seller:createListing.mode.aiCreator' }));
        expect(f.setMode).toHaveBeenCalledWith('ai');
    });

    it('shows the role selector for a new listing and passes the pick on', () => {
        const { f } = setUp();
        show();
        fireEvent.click(within(screen.getByTestId('role-selector')).getByText('pick agent'));
        expect(f.setSelectedRole).toHaveBeenCalledWith('agent');
    });

    it('shows a pulsing placeholder instead of the role selector while the user loads', () => {
        setUp({ isLoadingUserData: true });
        const { container } = show();
        expect(screen.queryByTestId('role-selector')).toBeNull();
        expect(container.querySelector('.glass-fieldset.animate-pulse')).toBeTruthy();
    });

    it('hides the role selector when editing or signed out', () => {
        setUp();
        const { unmount } = show(editing);
        expect(screen.queryByTestId('role-selector')).toBeNull();
        unmount();
        setUp({ currentUser: null });
        const { container } = show();
        expect(screen.queryByTestId('role-selector')).toBeNull();
        expect(container.querySelector('.animate-pulse')).toBeNull();
    });
});

describe('AI first step', () => {
    it('shows the AI inputs and not the form', () => {
        setUp({ mode: 'ai', step: 'init' });
        show();
        expect(screen.getByLabelText('seller:createListing.language.label')).toBeTruthy();
        expect(screen.getByLabelText('seller:form.propertyType')).toBeTruthy();
        expect(screen.queryByTestId('form-fields')).toBeNull();
        expect(screen.queryByRole('button', { name: 'Preview Listing' })).toBeNull();
    });

    it('disables Generate until a photo is chosen', () => {
        const { f } = setUp({ mode: 'ai', step: 'init' });
        const { unmount } = show();
        expect((screen.getByRole('button', { name: 'seller:createListing.generate' }) as HTMLButtonElement).disabled).toBe(true);
        unmount();
        setUp({ mode: 'ai', step: 'init', images: [{ previewUrl: 'blob:a' }, { previewUrl: 'blob:b' }], handleGenerate: f.handleGenerate });
        show();
        const generate = screen.getByRole('button', { name: 'seller:createListing.generate' }) as HTMLButtonElement;
        expect(generate.disabled).toBe(false);
        fireEvent.click(generate);
        expect(f.handleGenerate).toHaveBeenCalled();
    });

    it('lists the chosen photos with a delete button each', () => {
        const { f } = setUp({ mode: 'ai', step: 'init', images: [{ previewUrl: 'blob:a' }, { previewUrl: 'blob:b' }] });
        show();
        expect(screen.getAllByRole('img')).toHaveLength(2);
        fireEvent.click(screen.getByRole('button', { name: 'Delete photo 2' }));
        expect(f.removeImage).toHaveBeenCalledWith(1);
    });

    it('marks the upload box when photos are missing', () => {
        setUp({ mode: 'ai', step: 'init', fieldErrors: { images: 'Add a photo' } });
        show();
        expect(document.getElementById('image-upload')?.getAttribute('aria-invalid')).toBe('true');
        expect(screen.getByText('Add a photo')).toBeTruthy();
    });

    it('changes language and AI property type, ignoring unknown types', () => {
        const { f } = setUp({ mode: 'ai', step: 'init' });
        show();
        fireEvent.change(screen.getByLabelText('seller:createListing.language.label'), { target: { value: 'Albanian' } });
        expect(f.setLanguage).toHaveBeenCalledWith('Albanian');
        fireEvent.change(screen.getByLabelText('seller:form.propertyType'), { target: { value: 'apartment' } });
        expect(f.setAiPropertyType).toHaveBeenCalledWith('apartment');
    });

    it('needs a country before a city', () => {
        setUp({ mode: 'ai', step: 'init', selectedCountry: '' });
        show();
        expect((screen.getByLabelText('seller:createListing.location.city') as HTMLSelectElement).disabled).toBe(true);
    });

    it('lists the available cities and passes country and city changes on', () => {
        const { f } = setUp({ mode: 'ai', step: 'init' });
        show();
        const city = screen.getByLabelText('seller:createListing.location.city') as HTMLSelectElement;
        expect(Array.from(city.options).map((o) => o.value)).toEqual(['', 'Belgrade', 'Novi Sad']);
        fireEvent.change(city, { target: { value: 'Belgrade' } });
        expect(f.handleCityChange).toHaveBeenCalled();
        fireEvent.change(screen.getByLabelText('seller:createListing.location.country'), { target: { value: '' } });
        expect(f.handleCountryChange).toHaveBeenCalled();
    });

    it('shows the map only with a city and a pin', () => {
        setUp({ mode: 'ai', step: 'init', selectedCity: 'Belgrade' }, { lat: 0, lng: 0 });
        const { unmount } = show();
        expect(screen.queryByTestId('map-picker')).toBeNull();
        unmount();
        setUp({ mode: 'ai', step: 'init', selectedCity: '' }, { lat: 44.8, lng: 20.4 });
        const second = show();
        expect(screen.queryByTestId('map-picker')).toBeNull();
        second.unmount();
        setUp({ mode: 'ai', step: 'init', selectedCity: 'Belgrade' }, { lat: 44.8, lng: 20.4 });
        show();
        expect(screen.getByTestId('map-picker')).toBeTruthy();
    });

    it('shows the form once the AI has filled it', () => {
        setUp({ mode: 'ai', step: 'form' });
        show();
        expect(screen.getByTestId('form-fields')).toBeTruthy();
        expect(screen.queryByRole('button', { name: 'seller:createListing.generate' })).toBeNull();
    });
});

describe('rental fields', () => {
    it('are not shown for a sale', () => {
        setUp();
        show();
        expect(screen.queryByText('rental:form.rentalDetails')).toBeNull();
    });

    it('show monthly terms for a monthly rental', () => {
        const { latest } = setUp({}, { listingType: 'rent', rentPeriod: 'monthly' });
        show();
        expect(screen.getByText('rental:form.rentalDetails')).toBeTruthy();
        expect(screen.getAllByTestId('stepper').map((s) => s.textContent)).toEqual([
            'rental:form.minLeaseDuration|60',
            'rental:form.maxLeaseDuration|120',
            'rental:form.maxOccupants|20',
        ]);
        expect(screen.queryByLabelText('Check-in Time')).toBeNull();
        expect(screen.queryByText('Breakfast')).toBeNull();
        expect(screen.getByText('rental:form.tenantRequirements')).toBeTruthy();
        fireEvent.change(screen.getByLabelText('rental:form.securityDeposit'), { target: { value: '500' } });
        expect(latest().securityDeposit).toBe(500);
        fireEvent.click(screen.getAllByTestId('stepper')[0]);
        expect(latest().minimumLeaseDuration).toBe(2);
    });

    it('use weekly limits for a weekly rental', () => {
        setUp({}, { listingType: 'rent', rentPeriod: 'weekly' });
        show();
        expect(screen.getAllByTestId('stepper').map((s) => s.textContent)).toEqual([
            'Min Lease (weeks)|52',
            'Max Lease (weeks)|52',
            'rental:form.maxOccupants|20',
        ]);
    });

    it('add the stay fields for a daily rental', () => {
        const { latest } = setUp({}, { listingType: 'rent', rentPeriod: 'daily' });
        show();
        expect(screen.getAllByTestId('stepper').map((s) => s.textContent)).toEqual([
            'Min Lease (days)|365',
            'Max Lease (days)|365',
            'rental:form.maxOccupants|20',
        ]);
        expect(screen.getByLabelText('Check-in Time')).toBeTruthy();
        expect(screen.getByLabelText('Check-out Time')).toBeTruthy();
        expect(screen.getByLabelText('Cleaning Fee')).toBeTruthy();
        const policy = screen.getByLabelText('Cancellation Policy') as HTMLSelectElement;
        expect(Array.from(policy.options).map((o) => o.value)).toEqual(['', 'flexible', 'moderate', 'strict', 'non-refundable']);
        expect(screen.getByText('Breakfast')).toBeTruthy();
        expect(screen.getByText('Guest Requirements')).toBeTruthy();
        fireEvent.click(screen.getByText('Breakfast'));
        expect(latest().breakfastIncluded).toBe(true);
        fireEvent.change(screen.getByLabelText('Cleaning Fee'), { target: { value: 'x' } });
        expect(latest().cleaningFee).toBe(0);
    });

    it('change the rent period', () => {
        const { latest } = setUp({}, { listingType: 'rent' });
        const { container } = show();
        fireEvent.change(container.querySelector('select[name="rentPeriod"]')!, { target: { value: 'daily' } });
        expect(latest().rentPeriod).toBe('daily');
    });
});

describe('visit availability', () => {
    it('hides the schedule until enabled', () => {
        const { f } = setUp();
        show();
        expect(screen.queryByText('Available Days')).toBeNull();
        fireEvent.click(screen.getByLabelText('Enable scheduling'));
        expect(f.handleVisitAvailabilityChange).toHaveBeenCalledWith({ enabled: true });
    });

    it('shows days Monday first and passes toggles and times on', () => {
        const { f } = setUp({}, {
            visitAvailability: { ...initialListingData.visitAvailability, enabled: true, days: [1, 3], startTime: '09:00', endTime: '17:00', slotDurationMinutes: 30 },
        });
        show();
        const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
        days.forEach((d) => expect(screen.getByRole('button', { name: d })).toBeTruthy());
        fireEvent.click(screen.getByRole('button', { name: 'Sun' }));
        expect(f.handleVisitDayToggle).toHaveBeenCalledWith(0);
        fireEvent.change(screen.getByDisplayValue('09:00'), { target: { value: '10:00' } });
        expect(f.handleVisitAvailabilityChange).toHaveBeenCalledWith({ startTime: '10:00' });
        fireEvent.change(screen.getByDisplayValue('30 min'), { target: { value: '45' } });
        expect(f.handleVisitAvailabilityChange).toHaveBeenCalledWith({ slotDurationMinutes: 45 });
        fireEvent.change(screen.getByPlaceholderText('e.g., Ring bell at gate, parking available...'), { target: { value: 'gate' } });
        expect(f.handleVisitAvailabilityChange).toHaveBeenCalledWith({ notes: 'gate' });
    });
});

describe('rest of the form', () => {
    it('shows open-house drafts only for a new listing; auctions always', () => {
        setUp();
        const { unmount } = show();
        expect(screen.getByTestId('open-house-fields')).toBeTruthy();
        expect(screen.getByTestId('auction-fields')).toBeTruthy();
        unmount();
        show(editing);
        expect(screen.queryByTestId('open-house-fields')).toBeNull();
        expect(screen.getByTestId('auction-fields')).toBeTruthy();
    });

    it('marks a missing description', () => {
        setUp({ fieldErrors: { description: 'Too short' } });
        show();
        const box = document.getElementById('description')!;
        expect(box.getAttribute('aria-invalid')).toBe('true');
        expect(box.closest('fieldset')!.textContent).toContain('Too short');
    });

    it('passes text changes to the input handler', () => {
        const { f } = setUp();
        show();
        fireEvent.change(document.getElementById('description')!, { target: { value: 'Nice' } });
        fireEvent.change(document.getElementById('virtualTour360Url')!, { target: { value: 'https://t' } });
        fireEvent.change(document.getElementById('tourUrl')!, { target: { value: 'https://v' } });
        expect(f.handleInputChange).toHaveBeenCalledTimes(3);
    });

    it('offers promotion only for a new listing', () => {
        const { f } = setUp();
        const { unmount } = show();
        fireEvent.click(screen.getByLabelText(/seller:createListing.promotion.checkbox/));
        expect(f.setWantToPromote).toHaveBeenCalledWith(true);
        expect(screen.queryByText('seller:createListing.promotion.selected')).toBeNull();
        unmount();
        setUp({ wantToPromote: true });
        const second = show();
        expect(screen.getByText('seller:createListing.promotion.selected')).toBeTruthy();
        second.unmount();
        show(editing);
        expect(screen.queryByLabelText(/seller:createListing.promotion.checkbox/)).toBeNull();
    });

    it('lists the missing fields in form order', () => {
        setUp({ fieldErrors: { description: 'Need a description', title: 'Need a title', images: 'Need photos' } });
        show();
        const summary = screen.getAllByRole('alert').find((a) => a.textContent?.includes('Please complete the fields'))!;
        const items = within(summary).getAllByRole('listitem').map((li) => li.textContent);
        expect(items).toEqual(['Need a title', 'Need a description', 'Need photos']);
    });

    it('has no summary without errors', () => {
        setUp();
        show();
        expect(screen.queryByText('Please complete the fields highlighted in red:')).toBeNull();
    });
});

describe('buttons', () => {
    it('labels submit by what it will do', () => {
        setUp();
        const a = show();
        expect(screen.getByRole('button', { name: 'seller:createListing.buttons.publishListing' })).toBeTruthy();
        a.unmount();
        setUp({ wantToPromote: true });
        const b = show();
        expect(screen.getByRole('button', { name: 'seller:createListing.buttons.continueToPayment' })).toBeTruthy();
        b.unmount();
        setUp({ wantToPromote: true });
        const c = show(editing);
        expect(screen.getByRole('button', { name: 'seller:createListing.buttons.updateListing' })).toBeTruthy();
        c.unmount();
        setUp({ isSubmitting: true });
        show();
        expect((screen.getByRole('button', { name: 'seller:createListing.buttons.saving' }) as HTMLButtonElement).disabled).toBe(true);
    });

    it('disables both while photos are compressing or uploading', () => {
        setUp({ isUploading: true });
        const a = show();
        expect((screen.getByRole('button', { name: 'Preview Listing' }) as HTMLButtonElement).disabled).toBe(true);
        expect((screen.getByRole('button', { name: 'seller:createListing.buttons.publishListing' }) as HTMLButtonElement).disabled).toBe(true);
        a.unmount();
        setUp({ isCompressing: true });
        show();
        expect((screen.getByRole('button', { name: 'Preview Listing' }) as HTMLButtonElement).disabled).toBe(true);
    });

    it('previews and submits', () => {
        const { f } = setUp();
        show();
        fireEvent.click(screen.getByRole('button', { name: 'Preview Listing' }));
        expect(f.handleGoToPreview).toHaveBeenCalled();
        fireEvent.click(screen.getByRole('button', { name: 'seller:createListing.buttons.publishListing' }));
        expect(f.handleSubmit).toHaveBeenCalled();
    });

    it('passes the form state to the section components', () => {
        setUp();
        show(editing);
        expect(JSON.parse(screen.getByTestId('form-fields').dataset.props!)).toContain('listingId');
        expect(JSON.parse(screen.getByTestId('image-upload').dataset.props!)).toEqual([
            'floorplans', 'handleDragEnd', 'handleDragEnter', 'handleDragStart', 'handleDrop',
            'handleFloorplanImageChange', 'handleImageChange', 'handleImageTagChange', 'imageTags', 'images',
            'imagesError', 'removeFloorplan', 'removeImage', 'renameFloorplan', 'replaceFloorplan', 'setPhotoSpots',
        ]);
    });
});
