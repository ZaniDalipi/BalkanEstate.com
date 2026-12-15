/**
 * Characterization of ListingPropertyFeatures before its split (P3-B6e): the
 * tag lists, the quick amenities, which feature questions each property type
 * gets, the detail selects and their options, and the memo comparator.
 */
import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import { initialListingData, type ListingData } from '@/src/features/seller/domain/listingForm';
import ListingPropertyFeatures from '@/src/features/seller/presentation/components/ListingPropertyFeatures';

const tStable = { t: (key: string, def?: unknown) => (typeof def === 'string' ? def : key) };
vi.mock('react-i18next', () => ({ useTranslation: () => tStable }));

const renders = vi.hoisted(() => ({ tagLists: 0 }));
vi.mock('@/src/features/seller/presentation/components/form/ListingFormControls', async (orig) => {
    const actual = await orig<Record<string, unknown>>();
    return {
        ...actual,
        TagListInput: ({ label, tags, setTags }: { label: string; tags: string[]; setTags: (t: string[]) => void }) => {
            renders.tagLists += 1;
            return (
                <div data-testid="tag-list" data-label={label}>
                    {tags.join('|')}
                    <button type="button" onClick={() => setTags(['set-by-test'])}>{`set ${label}`}</button>
                </div>
            );
        },
        TriStateCheckbox: ({ label, value, onChange, error, anchorId }: {
            label: string; value?: boolean; onChange: (v: boolean | undefined) => void; error?: string; anchorId?: string;
        }) => (
            <button type="button" data-testid="tri" data-anchor={anchorId} data-error={error} data-value={String(value)} onClick={() => onChange(true)}>
                {label}
            </button>
        ),
    };
});

beforeEach(() => { renders.tagLists = 0; });

function setup(patch: Partial<ListingData> = {}) {
    let data: ListingData = { ...initialListingData, propertyType: 'apartment', ...patch } as ListingData;
    const setListingData = vi.fn((u: React.SetStateAction<ListingData>) => {
        data = typeof u === 'function' ? (u as (p: ListingData) => ListingData)(data) : u;
    });
    const handleInputChange = vi.fn();
    const fieldErrors = {};
    const utils = render(
        <ListingPropertyFeatures listingData={data} setListingData={setListingData} handleInputChange={handleInputChange} fieldErrors={fieldErrors} />,
    );
    return { ...utils, setListingData, handleInputChange, fieldErrors, latest: () => data, first: data };
}

const triLabels = () => screen.getAllByTestId('tri').map(b => b.textContent);
const options = (id: string) =>
    Array.from((document.getElementById(id) as HTMLSelectElement).options).map(o => `${o.value}=${o.textContent}`);

const ADV = 'seller:createListing.advancedDetails';
const LAND = 'seller:createListing.landDetails';
const PF = 'seller:createListing.propertyFeatures';

describe('ListingPropertyFeatures — tags and quick amenities', () => {
    it('renders the three tag lists and writes each field', () => {
        const { latest } = setup({ specialFeatures: ['a'], materials: ['b'], amenities: ['c'] });
        const lists = screen.getAllByTestId('tag-list');
        expect(lists.map(l => l.getAttribute('data-label'))).toEqual([
            'seller:createListing.fields.specialFeatures', 'seller:createListing.fields.materials', 'seller:createListing.fields.amenities',
        ]);
        fireEvent.click(within(lists[1]).getByRole('button'));
        expect(latest().materials).toEqual(['set-by-test']);
        expect(screen.getByText('seller:createListing.fields.amenitiesHint')).toBeInTheDocument();
        expect(screen.getByText('Popular amenities')).toBeInTheDocument();
    });

    it('offers ten quick amenities in order, pressed when already listed (case and space insensitive)', () => {
        setup({ amenities: ['  Sauna ', 'gym'] });
        const chips = ['Sauna', 'Wine Cellar', 'Panoramic', 'Jacuzzi', 'Hot Tub', 'Gym', 'Fireplace', 'BBQ', 'Home Cinema', 'Beach Access']
            .map(name => screen.getByRole('button', { name }));
        expect(chips.map(c => c.getAttribute('aria-pressed'))).toEqual(
            ['true', 'false', 'false', 'false', 'false', 'true', 'false', 'false', 'false', 'false'],
        );
    });

    it('a chip adds its exact tag, or removes every matching entry', () => {
        const a = setup({ amenities: ['pool'] });
        fireEvent.click(screen.getByRole('button', { name: 'Wine Cellar' }));
        expect(a.latest().amenities).toEqual(['pool', 'wine cellar']);
        a.unmount();
        const b = setup({ amenities: [' SAUNA', 'pool', 'sauna'] });
        fireEvent.click(screen.getByRole('button', { name: 'Sauna' }));
        expect(b.latest().amenities).toEqual(['pool']);
    });
});

describe('ListingPropertyFeatures — questions per property type', () => {
    it('an apartment gets all seven, with the elevator anchored for errors', () => {
        setup();
        expect(screen.getByText(`${PF}.title`)).toBeInTheDocument();
        expect(triLabels()).toEqual([
            `${PF}.balconyTerrace`, `${PF}.gardenYard`, `${PF}.elevator`, `${PF}.securitySystem`,
            `${PF}.airConditioning`, `${PF}.swimmingPool`, `${PF}.petsAllowed`,
        ]);
        const elevator = screen.getByText(`${PF}.elevator`);
        expect(elevator.getAttribute('data-anchor')).toBeTruthy();
        expect(screen.getByText(`${PF}.hint`)).toBeInTheDocument();
    });

    it('land gets vegetation, fenced and water source under land labels', () => {
        setup({ propertyType: 'land' });
        expect(screen.getByText('Land Features')).toBeInTheDocument();
        expect(triLabels()).toEqual(['Has Vegetation/Trees', 'Fenced/Secured', 'Has Water Source']);
    });

    it('parking gets only fenced/secured', () => {
        setup({ propertyType: 'parking' });
        expect(screen.getByText('Parking Features')).toBeInTheDocument();
        expect(triLabels()).toEqual(['Fenced/Secured']);
    });

    it('each question writes its own field', () => {
        const { latest } = setup();
        const fields = ['hasBalcony', 'hasGarden', 'hasElevator', 'hasSecurity', 'hasAirConditioning', 'hasPool', 'petsAllowed'] as const;
        screen.getAllByTestId('tri').forEach(b => fireEvent.click(b));
        for (const f of fields) expect(latest()[f]).toBe(true);
    });

    it('passes the elevator error through', () => {
        const data = { ...initialListingData, propertyType: 'apartment' } as ListingData;
        render(<ListingPropertyFeatures listingData={data} setListingData={vi.fn()} handleInputChange={vi.fn()} fieldErrors={{ hasElevator: 'Pick one' }} />);
        expect(screen.getByText(`${PF}.elevator`).getAttribute('data-error')).toBe('Pick one');
    });
});

describe('ListingPropertyFeatures — detail selects', () => {
    it('an interior gets six selects with their options', () => {
        const { handleInputChange } = setup({ heatingType: 'gas' } as Partial<ListingData>);
        expect(screen.getByText(`${ADV}.title`)).toBeInTheDocument();
        expect(screen.getByText(`${ADV}.hint`)).toBeInTheDocument();
        expect(options('furnishing')).toEqual([
            `any=${ADV}.furnishing.notSpecified`, `furnished=${ADV}.furnishing.furnished`,
            `semi-furnished=${ADV}.furnishing.semiFurnished`, `unfurnished=${ADV}.furnishing.unfurnished`,
        ]);
        expect(options('heatingType').map(o => o.split('=')[0])).toEqual(['any', 'central', 'electric', 'gas', 'oil', 'heat-pump', 'solar', 'wood', 'none']);
        expect(options('heatingType')[5]).toBe(`heat-pump=${ADV}.heatingType.heatPump`);
        expect(options('condition').map(o => o.split('=')[0])).toEqual(['any', 'new', 'excellent', 'good', 'fair', 'needs-renovation']);
        expect(options('condition')[5]).toBe(`needs-renovation=${ADV}.condition.needsRenovation`);
        expect(options('viewType').map(o => o.split('=')[0])).toEqual(['any', 'sea', 'mountain', 'city', 'park', 'garden', 'street']);
        expect(options('energyRating')).toEqual([
            `any=${ADV}.energyRating.notSpecified`, `A+=${ADV}.energyRating.aPlus`, `A=${ADV}.energyRating.a`, `B=${ADV}.energyRating.b`,
            `C=${ADV}.energyRating.c`, `D=${ADV}.energyRating.d`, `E=${ADV}.energyRating.e`, `F=${ADV}.energyRating.f`, `G=${ADV}.energyRating.g`,
        ]);
        expect(options('orientation').map(o => o.split('=')[0])).toEqual(
            ['any', 'north', 'northEast', 'east', 'southEast', 'south', 'southWest', 'west', 'northWest'],
        );
        expect((document.getElementById('heatingType') as HTMLSelectElement).value).toBe('gas');
        expect(screen.getByLabelText(`${ADV}.heatingType.label`)).toBe(document.getElementById('heatingType'));
        fireEvent.change(document.getElementById('orientation')!, { target: { value: 'south' } });
        expect(handleInputChange).toHaveBeenCalledTimes(1);
        expect(document.querySelectorAll('select')).toHaveLength(6);
    });

    it('land and parking get condition and view under the land labels', () => {
        setup({ propertyType: 'parking' });
        expect(screen.getByText(`${LAND}.title`)).toBeInTheDocument();
        expect(screen.getByText(`${LAND}.hint`)).toBeInTheDocument();
        expect(document.querySelectorAll('select')).toHaveLength(2);
        expect(options('condition')).toEqual([
            `any=${LAND}.condition.notSpecified`, `excellent=${LAND}.condition.readyToBuild`, `good=${LAND}.condition.cleared`,
            `fair=${LAND}.condition.partiallyCleared`, `needs-renovation=${LAND}.condition.needsClearing`,
        ]);
        expect(options('viewType')).toEqual([
            `any=${LAND}.viewAccess.notSpecified`, `sea=${LAND}.viewAccess.seaView`, `mountain=${LAND}.viewAccess.mountainView`,
            `city=${LAND}.viewAccess.cityView`, `park=${LAND}.viewAccess.parkView`, `garden=${LAND}.viewAccess.natureView`,
            `street=${LAND}.viewAccess.roadAccess`,
        ]);
        expect(screen.getByLabelText(`${LAND}.viewAccess.label`)).toBe(document.getElementById('viewType'));
    });
});

describe('ListingPropertyFeatures — memo', () => {
    it('skips a re-render when only fields it does not show change, re-renders for one it shows', () => {
        const { first, setListingData, handleInputChange, fieldErrors, rerender } = setup();
        const view = (d: ListingData) => (
            <ListingPropertyFeatures listingData={d} setListingData={setListingData} handleInputChange={handleInputChange} fieldErrors={fieldErrors} />
        );
        const before = renders.tagLists;
        rerender(view({ ...first, description: 'changed', price: 123 } as ListingData));
        expect(renders.tagLists).toBe(before);
        rerender(view({ ...first, orientation: 'east' } as ListingData));
        expect(renders.tagLists).toBe(before + 3);
    });
});
