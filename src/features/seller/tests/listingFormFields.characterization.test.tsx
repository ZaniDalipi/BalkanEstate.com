/**
 * Characterization of the listing form's main fields (`ListingFormFields`)
 * before it is split: place, title, price, type, the luxury-villa daily rental
 * block, the per-type counts, build status and the memo.
 */
import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';

const translation = {
    t: (key: string, fallback?: unknown) => (typeof fallback === 'string' ? fallback : key),
    i18n: { language: 'en', changeLanguage: vi.fn() },
};
vi.mock('react-i18next', () => ({
    useTranslation: () => translation,
    Trans: ({ children }: { children?: React.ReactNode }) => children,
    initReactI18next: { type: '3rdParty', init: vi.fn() },
}));

const renders = vi.hoisted(() => ({ map: 0 }));
vi.mock('@/src/features/seller/presentation/components/MapLocationPicker', () => ({
    default: (p: { address: string }) => {
        renders.map += 1;
        return <div data-testid="map-picker">{p.address}</div>;
    },
}));
vi.mock('@/src/features/developments', () => ({
    ResidenceSuggestions: (p: { listingId?: string; enabled: boolean }) => (
        <div data-testid="residences">{`${p.listingId ?? '-'}|${p.enabled}`}</div>
    ),
}));

const { default: ListingFormFields } = await import('@/src/features/seller/presentation/components/ListingFormFields');
const { initialListingData } = await import('@/src/features/seller/domain/listingForm');
type Data = typeof initialListingData;
type Props = React.ComponentProps<typeof ListingFormFields>;

const handlers = () => ({
    handleCountryChange: vi.fn(),
    handleCityChange: vi.fn(),
    handleInputChange: vi.fn(),
    handlePriceChange: vi.fn(),
    handleMapLocationChange: vi.fn(),
    handleMapAddressChange: vi.fn(),
});

const setUp = (data: Partial<Data> = {}, over: Partial<Props> = {}) => {
    let current: Data = { ...initialListingData, ...data };
    const setListingData = vi.fn((u: Data | ((p: Data) => Data)) => {
        current = typeof u === 'function' ? u(current) : u;
    });
    const props: Props = {
        listingData: current,
        setListingData,
        selectedCountry: 'Serbia',
        selectedCity: '',
        availableCities: [{ name: 'Belgrade' }, { name: 'Niš' }] as Props['availableCities'],
        getZoomLevel: 12,
        cityData: null,
        fieldErrors: {},
        ...handlers(),
        ...over,
    };
    const view = render(<ListingFormFields {...props} />);
    return { ...view, props, latest: () => current };
};

describe('place', () => {
    it('lists the countries and the available cities', () => {
        const { props } = setUp();
        const city = screen.getByLabelText(/seller:createListing.location.city/) as HTMLSelectElement;
        expect(Array.from(city.options).map((o) => o.value)).toEqual(['', 'Belgrade', 'Niš']);
        fireEvent.change(city, { target: { value: 'Belgrade' } });
        expect(props.handleCityChange).toHaveBeenCalled();
        const country = screen.getByLabelText(/seller:createListing.location.country/) as HTMLSelectElement;
        expect(country.options.length).toBeGreaterThan(5);
        fireEvent.change(country, { target: { value: '' } });
        expect(props.handleCountryChange).toHaveBeenCalled();
    });

    it('needs a country before a city', () => {
        setUp({}, { selectedCountry: '' });
        expect((screen.getByLabelText(/seller:createListing.location.city/) as HTMLSelectElement).disabled).toBe(true);
    });

    it('marks a missing country and city', () => {
        setUp({}, { fieldErrors: { country: 'Pick a country', city: 'Pick a city' } });
        expect(screen.getByLabelText(/seller:createListing.location.country/).getAttribute('aria-invalid')).toBe('true');
        expect(screen.getByText('Pick a country')).toBeTruthy();
        expect(screen.getByText('Pick a city')).toBeTruthy();
    });

    it('shows the map and nearby residences only with a city and a pin', () => {
        const a = setUp({ lat: 44.8, lng: 20.4 }, { selectedCity: '' });
        expect(screen.queryByTestId('map-picker')).toBeNull();
        a.unmount();
        const b = setUp({ lat: 0, lng: 0 }, { selectedCity: 'Belgrade' });
        expect(screen.queryByTestId('map-picker')).toBeNull();
        b.unmount();
        setUp({ lat: 44.8, lng: 20.4 }, { selectedCity: 'Belgrade', listingId: 'p1' });
        expect(screen.getByTestId('map-picker').textContent).toBe('Belgrade, Serbia');
        expect(screen.getByTestId('residences').textContent).toBe('p1|true');
    });

    it('gives the map the street address when there is one', () => {
        setUp({ lat: 44.8, lng: 20.4, streetAddress: 'Knez Mihailova 1' }, { selectedCity: 'Belgrade' });
        expect(screen.getByTestId('map-picker').textContent).toBe('Knez Mihailova 1');
    });
});

describe('title, id, address', () => {
    it('counts the title towards 50, amber past 40', () => {
        const a = setUp({ title: 'Short' });
        expect(screen.getByText('5/50').className).toContain('text-gray-300');
        a.unmount();
        setUp({ title: 'x'.repeat(41) });
        expect(screen.getByText('41/50').className).toContain('text-amber-600');
    });

    it('passes typing to the input handler', () => {
        const { props } = setUp();
        fireEvent.change(document.getElementById('title')!, { target: { value: 'a' } });
        fireEvent.change(document.getElementById('propertyId')!, { target: { value: 'a' } });
        fireEvent.change(document.getElementById('streetAddress')!, { target: { value: 'a' } });
        expect(props.handleInputChange).toHaveBeenCalledTimes(3);
    });

    it('marks a missing title', () => {
        setUp({}, { fieldErrors: { title: 'Need a title' } });
        expect(document.getElementById('title')!.getAttribute('aria-invalid')).toBe('true');
        expect(screen.getByText('Need a title')).toBeTruthy();
    });
});

describe('price', () => {
    it('shows the price with dots and the country currency', () => {
        const { container } = setUp({ price: 125000 }, { selectedCountry: 'Serbia' });
        expect((document.getElementById('price') as HTMLInputElement).value).toBe('125.000');
        expect(container.querySelector('#price + span')?.textContent).toBeTruthy();
    });

    it('leaves the box empty at zero', () => {
        setUp({ price: 0 });
        expect((document.getElementById('price') as HTMLInputElement).value).toBe('');
    });

    it('passes price typing to the price handler', () => {
        const { props } = setUp();
        fireEvent.change(document.getElementById('price')!, { target: { value: '5' } });
        expect(props.handlePriceChange).toHaveBeenCalled();
    });

    it('turning on negotiation clears the price; turning it off keeps it', () => {
        const a = setUp({ price: 900 });
        fireEvent.click(screen.getByLabelText('By Negotiation'));
        expect(a.latest()).toMatchObject({ isNegotiable: true, price: 0 });
        a.unmount();
        const b = setUp({ price: 900, isNegotiable: true });
        expect(document.getElementById('price')).toBeNull();
        expect(screen.getByText('Price will be shown as "By Negotiation"')).toBeTruthy();
        fireEvent.click(screen.getByLabelText('By Negotiation'));
        expect(b.latest()).toMatchObject({ isNegotiable: false, price: 900 });
    });
});

describe('type', () => {
    it('passes a type change to the input handler and badges a luxury villa', () => {
        const a = setUp();
        fireEvent.change(document.getElementById('propertyType')!, { target: { value: 'apartment' } });
        expect(a.props.handleInputChange).toHaveBeenCalled();
        expect(screen.queryByText('Appears in Luxury Villas')).toBeNull();
        a.unmount();
        setUp({ propertyType: 'luxury-villa' });
        expect(screen.getByText('Appears in Luxury Villas')).toBeTruthy();
    });

    it('asks a flat or premises for floors and orientation', () => {
        for (const propertyType of ['apartment', 'commercial'] as const) {
            const v = setUp({ propertyType, totalFloors: 5, floorNumber: 2 });
            expect(screen.getByLabelText('seller:createListing.fields.floorNumber')).toBeTruthy();
            const orientation = screen.getByLabelText('seller:createListing.advancedDetails.orientation.label') as HTMLSelectElement;
            expect(Array.from(orientation.options).map((o) => o.value)).toEqual(
                ['any', 'north', 'northEast', 'east', 'southEast', 'south', 'southWest', 'west', 'northWest'],
            );
            v.unmount();
        }
    });

    it('asks a house or villa for its storeys only', () => {
        for (const propertyType of ['house', 'villa', 'luxury-villa'] as const) {
            const v = setUp({ propertyType });
            expect(screen.getAllByLabelText('seller:createListing.fields.totalFloors')).toHaveLength(1);
            expect(screen.queryByLabelText('seller:createListing.fields.floorNumber')).toBeNull();
            v.unmount();
        }
        setUp({ propertyType: 'land' });
        expect(screen.queryByLabelText('seller:createListing.fields.totalFloors')).toBeNull();
    });
});

describe('luxury villa for rent', () => {
    it('is the only case with the daily rental block', () => {
        const a = setUp({ propertyType: 'luxury-villa', listingType: 'sale' });
        expect(screen.queryByText('Daily Rental Details')).toBeNull();
        a.unmount();
        const b = setUp({ propertyType: 'villa', listingType: 'rent' });
        expect(screen.queryByText('Daily Rental Details')).toBeNull();
        b.unmount();
        setUp({ propertyType: 'luxury-villa', listingType: 'rent' });
        expect(screen.getByText('Daily Rental Details')).toBeTruthy();
    });

    // Since the merge of main: the times are 24-hour ClockTimeInputs that write
    // listingData themselves; fee and policy still go through the input handler.
    it('writes the times to the listing, passes fee and policy to the input handler and toggles inclusions', () => {
        const { props, latest } = setUp({ propertyType: 'luxury-villa', listingType: 'rent' });
        fireEvent.change(screen.getByLabelText('Check-in Time'), { target: { value: '16:30' } });
        expect(latest().checkInTime).toBe('16:30');
        fireEvent.change(screen.getByLabelText('Cleaning Fee (€)'), { target: { value: '30' } });
        const policy = screen.getByLabelText('Cancellation Policy') as HTMLSelectElement;
        expect(Array.from(policy.options).map((o) => o.value)).toEqual(['', 'flexible', 'moderate', 'strict', 'non-refundable']);
        fireEvent.change(policy, { target: { value: 'strict' } });
        expect(props.handleInputChange).toHaveBeenCalledTimes(2);
        fireEvent.click(screen.getByRole('button', { name: 'Towels & Linen' }));
        expect(latest().towelsIncluded).toBe(true);
    });
});

describe('counts and areas', () => {
    it('labels offices by type and parking by type', () => {
        const a = setUp({ propertyType: 'commercial' });
        expect(screen.getByLabelText('Offices')).toBeTruthy();
        a.unmount();
        setUp({ propertyType: 'parking' });
        expect(screen.getByLabelText('Spaces')).toBeTruthy();
        const parkingType = screen.getByLabelText('Parking type') as HTMLSelectElement;
        expect(Array.from(parkingType.options).map((o) => o.textContent)).toEqual(['Garage', 'Underground', 'Covered', 'Outdoor']);
    });

    it('sets the parking type', () => {
        const { latest } = setUp({ propertyType: 'parking' });
        fireEvent.change(screen.getByLabelText('Parking type'), { target: { value: 'outdoor' } });
        expect(latest().parkingType).toBe('outdoor');
    });

    it('asks a house for bedrooms and bathrooms', () => {
        setUp({ propertyType: 'house' });
        expect(screen.getByLabelText('seller:createListing.fields.bedrooms')).toBeTruthy();
        expect(screen.getByLabelText('seller:createListing.fields.bathrooms')).toBeTruthy();
    });

    it('shows an error under a count', () => {
        setUp({ propertyType: 'house' }, { fieldErrors: { bedrooms: 'Add bedrooms' } });
        expect(screen.getByText('Add bedrooms')).toBeTruthy();
    });
});

describe('build status', () => {
    it('is not asked for land', () => {
        setUp({ propertyType: 'land' });
        expect(screen.queryByRole('group', { name: 'Build status' })).toBeNull();
    });

    it('asks a finished building for its year built', () => {
        setUp({ propertyType: 'house', constructionStatus: 'ready' });
        const group = screen.getByRole('group', { name: 'Build status' });
        expect(within(group).getByRole('button', { name: 'Ready' }).getAttribute('aria-pressed')).toBe('true');
        expect(screen.getByLabelText('seller:createListing.fields.yearBuilt')).toBeTruthy();
        expect(document.getElementById('expectedCompletionYear')).toBeNull();
    });

    it('asks a building under construction for an optional year', () => {
        const { latest } = setUp({ propertyType: 'house', constructionStatus: 'under-construction', expected_completion_year: 2028 });
        const year = document.getElementById('expectedCompletionYear') as HTMLInputElement;
        expect(year.value).toBe('2028');
        expect(screen.getByText('(optional)')).toBeTruthy();
        fireEvent.change(year, { target: { value: '20353333' } });
        expect(latest().expected_completion_year).toBe(2035);
    });

    it('drops the completion year when switched back to ready, keeps it the other way', () => {
        const a = setUp({ propertyType: 'house', constructionStatus: 'under-construction', expected_completion_year: 2028 });
        fireEvent.click(screen.getByRole('button', { name: 'Ready' }));
        expect(a.latest()).toMatchObject({ constructionStatus: 'ready', expected_completion_year: 0 });
        a.unmount();
        const b = setUp({ propertyType: 'house', constructionStatus: 'ready', expected_completion_year: 2029 });
        fireEvent.click(screen.getByRole('button', { name: 'Under construction' }));
        expect(b.latest()).toMatchObject({ constructionStatus: 'under-construction', expected_completion_year: 2029 });
    });

    it('marks a bad completion year', () => {
        setUp({ propertyType: 'house', constructionStatus: 'under-construction' }, { fieldErrors: { expectedCompletionYear: 'Not a year' } });
        expect(document.getElementById('expectedCompletionYear')!.getAttribute('aria-invalid')).toBe('true');
        expect(screen.getByText('Not a year')).toBeTruthy();
    });
});

describe('memo', () => {
    it('skips a re-render when only an unshown field changes, not when a shown one does', () => {
        const data: Data = { ...initialListingData, lat: 44.8, lng: 20.4 };
        const props: Props = {
            listingData: data, setListingData: vi.fn(), selectedCountry: 'Serbia', selectedCity: 'Belgrade',
            availableCities: [], getZoomLevel: 12, cityData: null, fieldErrors: {}, ...handlers(),
        };
        const { rerender } = render(<ListingFormFields {...props} />);
        const before = renders.map;
        rerender(<ListingFormFields {...props} listingData={{ ...data, description: 'typed' }} />);
        expect(renders.map).toBe(before);
        rerender(<ListingFormFields {...props} listingData={{ ...data, title: 'typed' }} />);
        expect(renders.map).toBe(before + 1);
        rerender(<ListingFormFields {...props} listingData={{ ...data, title: 'typed' }} fieldErrors={{ title: 'x' }} />);
        expect(renders.map).toBe(before + 2);
    });
});
