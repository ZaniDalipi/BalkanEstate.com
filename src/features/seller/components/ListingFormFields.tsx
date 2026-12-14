import React, { memo } from 'react';
import { useTranslation } from 'react-i18next';
import { ClockTimeInput } from '@/src/shared/components/forms/ClockTimeInput';
import { BALKAN_LOCATIONS, CityData } from '@/utils/balkanLocations';
import { getCurrencySymbol } from '@/utils/currency';
import { PROPERTY_TYPE_OPTIONS } from '@/shared/constants/propertyTypes';
import {
    PARKING_TYPES,
    typeHasAttribute,
    type ParkingType,
    type TypeAttribute,
} from '@/shared/property/typeAttributes';
import { typeHasMeasuredBreakdown } from '@/shared/property/area';
import { SoftIcon, type SoftIconName } from '@/src/shared/illustrations';

/** English shown while a locale still lacks the parking-type keys. */
const PARKING_TYPE_FALLBACKS: Record<ParkingType, string> = {
    garage: 'Garage',
    underground: 'Underground',
    covered: 'Covered',
    outdoor: 'Outdoor',
};
import MapLocationPicker from './MapLocationPicker';
import { ParkingSpotsField } from '../presentation/components/ParkingSpotsField';
import { ExtraSpacesSection } from '../presentation/components/ExtraSpacesSection';
import { parkingSpotsMode } from '../domain/parkingSpots';
import { ResidenceSuggestions } from '@/src/features/developments/components/public/ResidenceSuggestions';
import NumberInputWithSteppers from '@/components/shared/NumberInputWithSteppers';
import type { ListingData, ImageData, FieldErrors } from './ListingFormHelpers';
import {
    COMPLETION_YEAR_HORIZON,
    MIN_COMPLETION_YEAR,
    readCompletionYearInput,
} from '@/shared/property/construction';
import { floatingInputClasses, floatingSelectLabelClasses, inputBaseClasses, labelClasses, selectClasses, errorFieldClasses, errorLabelClasses, fieldAnchorId, FieldError, RequiredMark } from './ListingFormHelpers';

const chevronIcon = (
    <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-gray-400">
        <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20">
            <path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z"/>
        </svg>
    </div>
);

interface ListingFormFieldsProps {
    listingData: ListingData;
    setListingData: React.Dispatch<React.SetStateAction<ListingData>>;
    selectedCountry: string;
    selectedCity: string;
    availableCities: CityData[];
    handleCountryChange: (e: React.ChangeEvent<HTMLSelectElement>) => void;
    handleCityChange: (e: React.ChangeEvent<HTMLSelectElement>) => void;
    handleInputChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => void;
    handlePriceChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
    handleMapLocationChange: (lat: number, lng: number) => void;
    handleMapAddressChange: (address: string) => void;
    getZoomLevel: number;
    cityData: CityData | null;
    fieldErrors: FieldErrors;
    /** Saved listing id (edit mode) — enables attaching to a nearby residence. */
    listingId?: string;
}


/**
 * Fields this component never renders, so a change to one of them cannot
 * change anything on screen here.
 *
 * They are skipped for the reason the memo exists at all: they are the large,
 * frequently-rewritten ones — a description being typed, an image list being
 * reordered — and re-rendering the map picker on every keystroke of the
 * description is what this comparator was written to avoid.
 */
export const UNRENDERED_LISTING_FIELDS: ReadonlySet<string> = new Set([
    'description',
    'image_tags',
    'amenities',
    'specialFeatures',
    'materials',
    'tenantRequirements',
    'visitAvailability',
]);

/**
 * Compare the listing data this component actually shows.
 *
 * Deliberately a deny-list. It used to be an allow-list of every field to
 * compare, which meant adding a field to the form and forgetting to add it
 * here produced an input that silently would not change: React saw equal
 * props and skipped the render, so the number on screen stayed put while the
 * state behind it moved. Three fields had drifted that way.
 *
 * Inverted, the failure mode inverts with it. Forget to list a new field and
 * the worst that happens is one extra re-render; the field still works. A
 * test holds the exclusions to fields this component does not read.
 */
export const listingDataEqual = (a: ListingData, b: ListingData): boolean => {
    if (a === b) return true;

    for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
        if (UNRENDERED_LISTING_FIELDS.has(key)) continue;
        if (a[key as keyof ListingData] !== b[key as keyof ListingData]) return false;
    }

    return true;
};

const ListingFormFields: React.FC<ListingFormFieldsProps> = memo(({
    listingData,
    setListingData,
    selectedCountry,
    selectedCity,
    availableCities,
    handleCountryChange,
    handleCityChange,
    handleInputChange,
    handlePriceChange,
    handleMapLocationChange,
    handleMapAddressChange,
    getZoomLevel,
    cityData,
    fieldErrors,
    listingId,
}) => {
    const { t } = useTranslation(['newListing', 'seller', 'common', 'validation']);

    /** Does the chosen type carry this attribute? */

    const has = (attribute: TypeAttribute) => typeHasAttribute(listingData.propertyType, attribute);

    /**
     * Does the chosen type already ask for a breakdown that adds up to a
     * total area — an apartment's gross and net, a villa's plot and build, a
     * shop's open-plan floor?
     *
     * Asking those three questions and then a fourth, generic "Area", left a
     * seller staring at land, building *and* total-area boxes for one villa
     * with no indication which one the listing is actually sized by — and
     * filling the breakdown while skipping the one that looked redundant is
     * exactly how a real villa ended up stored as "0 m²". The generic field
     * below is now only asked where there is nothing else to derive a total
     * from; everywhere else the total is combined from the breakdown at
     * submit time (see `resolveTotalArea`), the same figure the type's own
     * fields already describe.
     */
    const hasMeasuredBreakdown = typeHasMeasuredBreakdown(listingData.propertyType);


    return (
        <>
            <fieldset className="grid grid-cols-1 md:grid-cols-2 gap-5 min-w-0">
                {/* Country Dropdown */}
                <div id={fieldAnchorId('country')}>
                    <label htmlFor="country" className={`${labelClasses} ${fieldErrors.country ? errorLabelClasses : ''}`}>
                        {t('seller:createListing.location.country')}<RequiredMark />
                    </label>
                    <div className="relative">
                        <select
                            id="country"
                            value={selectedCountry}
                            onChange={handleCountryChange}
                            className={`${selectClasses} ${fieldErrors.country ? errorFieldClasses : ''}`}
                            required
                            aria-invalid={!!fieldErrors.country}
                        >
                            <option value="">{t('seller:createListing.location.selectCountry')}</option>
                            {BALKAN_LOCATIONS.map(country => (
                                <option key={country.code} value={country.name}>
                                    {country.name}
                                </option>
                            ))}
                        </select>
                        {chevronIcon}
                    </div>
                    <FieldError message={fieldErrors.country} />
                </div>

                {/* City Dropdown */}
                <div id={fieldAnchorId('city')}>
                    <label htmlFor="city" className={`${labelClasses} ${fieldErrors.city ? errorLabelClasses : ''}`}>
                        {t('seller:createListing.location.city')}<RequiredMark />
                    </label>
                    <div className="relative">
                        <select
                            id="city"
                            value={selectedCity}
                            onChange={handleCityChange}
                            className={`${selectClasses} ${fieldErrors.city ? errorFieldClasses : ''}`}
                            required
                            disabled={!selectedCountry}
                            aria-invalid={!!fieldErrors.city}
                        >
                            <option value="">{t('seller:createListing.location.selectCity')}</option>
                            {availableCities.map(city => (
                                <option key={city.name} value={city.name}>
                                    {city.name}
                                </option>
                            ))}
                        </select>
                        {chevronIcon}
                    </div>
                    <FieldError message={fieldErrors.city} />
                </div>

                {/* Show interactive map when city is selected */}
                {selectedCity && listingData.lat !== 0 && listingData.lng !== 0 && (
                    <div className="md:col-span-2">
                        <MapLocationPicker
                            lat={listingData.lat}
                            lng={listingData.lng}
                            address={listingData.streetAddress || `${selectedCity}, ${selectedCountry}`}
                            zoom={getZoomLevel}
                            country={selectedCountry}
                            city={selectedCity}
                            cityLat={cityData?.lat}
                            cityLng={cityData?.lng}
                            onLocationChange={handleMapLocationChange}
                            onAddressChange={handleMapAddressChange}
                        />
                        <div className="mt-3">
                            <ResidenceSuggestions
                                lat={listingData.lat}
                                lng={listingData.lng}
                                country={selectedCountry}
                                city={selectedCity}
                                listingId={listingId}
                                enabled={!!selectedCity}
                            />
                        </div>
                    </div>
                )}

                {/* Listing Title */}
                <div className="md:col-span-2" id={fieldAnchorId('title')}>
                    <label htmlFor="title" className={`${labelClasses} ${fieldErrors.title ? errorLabelClasses : ''}`}>
                        {t('seller:createListing.fields.listingTitle')}<RequiredMark />
                    </label>
                    <input type="text" id="title" name="title" value={listingData.title} onChange={handleInputChange} className={`${inputBaseClasses} ${fieldErrors.title ? errorFieldClasses : ''}`} placeholder={t('seller:createListing.fields.titleHint')} required maxLength={50} aria-describedby="titleHint" aria-invalid={!!fieldErrors.title} />
                    <FieldError message={fieldErrors.title} />
                    <div className="flex justify-between items-center mt-1">
                        <p id="titleHint" className="text-xs text-gray-400">
                            {t('seller:createListing.fields.titleHint')}
                        </p>
                        <span className={`text-xs ${listingData.title.length > 40 ? 'text-amber-600' : 'text-gray-300'}`}>
                            {listingData.title.length}/50
                        </span>
                    </div>
                </div>

                {/* Property ID (optional, for agency/agent internal tracking) */}
                <div className="md:col-span-2">
                    <label htmlFor="propertyId" className={labelClasses}>{t('seller:createListing.fields.propertyId')}</label>
                    <input type="text" id="propertyId" name="propertyId" value={listingData.propertyId} onChange={handleInputChange} className={inputBaseClasses} placeholder={t('seller:createListing.fields.propertyIdPlaceholder')} maxLength={50} aria-describedby="propertyIdHint" />
                    <p id="propertyIdHint" className="mt-1 text-xs text-gray-400">
                        {t('seller:createListing.fields.propertyIdHint')}
                    </p>
                </div>

                {/* Address */}
                <div className="md:col-span-2">
                    <label htmlFor="streetAddress" className={labelClasses}>{t('seller:createListing.location.address')}</label>
                    <input type="text" id="streetAddress" name="streetAddress" value={listingData.streetAddress} onChange={handleInputChange} className={inputBaseClasses} placeholder={t('seller:createListing.location.addressHint')} aria-describedby="addressHint" />
                    <p id="addressHint" className="mt-1 text-xs text-gray-400">
                        {t('seller:createListing.location.addressHint')}
                        <br />
                        <span className="text-gray-300">{t('seller:createListing.location.addressExamples')}</span>
                    </p>
                </div>

                {/* Price */}
                <div className="md:col-span-2" id={fieldAnchorId('price')}>
                    <label htmlFor="price" className={`${labelClasses} ${fieldErrors.price ? errorLabelClasses : ''}`}>
                        {t('seller:createListing.fields.price')}<RequiredMark />
                    </label>
                    {!listingData.isNegotiable && (
                        <div className="relative">
                            <input type="text" id="price" inputMode="numeric" name="price" value={listingData.price > 0 ? new Intl.NumberFormat('de-DE').format(listingData.price) : ''} onChange={handlePriceChange} className={`${inputBaseClasses} pl-10 ${fieldErrors.price ? errorFieldClasses : ''}`} placeholder="0" required aria-invalid={!!fieldErrors.price} />
                            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 font-medium">{getCurrencySymbol(selectedCountry)}</span>
                        </div>
                    )}
                    <FieldError message={fieldErrors.price} />
                    {listingData.isNegotiable && (
                        <div className="flex items-center gap-2 h-12 px-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 font-medium text-sm">
                            <SoftIcon name="chat" className="w-5 h-5 flex-shrink-0" />
                            {t('seller:createListing.fields.priceByNegotiation', 'Price will be shown as "By Negotiation"')}
                        </div>
                    )}
                    <label className="flex items-center gap-2 mt-2 cursor-pointer select-none group">
                        <input
                            type="checkbox"
                            checked={listingData.isNegotiable}
                            onChange={(e) => {
                                const checked = e.target.checked;
                                setListingData(prev => ({
                                    ...prev,
                                    isNegotiable: checked,
                                    ...(checked ? { price: 0 } : {}),
                                }));
                            }}
                            className="w-4 h-4 rounded border-gray-300 text-primary focus:ring-primary/20 transition-colors"
                        />
                        <span className="text-sm text-gray-600 group-hover:text-gray-800 transition-colors">
                            {t('seller:form.negotiable', 'By Negotiation')}
                        </span>
                    </label>
                </div>
            </fieldset>

            {/* Property Type Selection */}
            <fieldset className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 items-end">
                <div>
                    <div className="relative">
                        <select name="propertyType" id="propertyType" value={listingData.propertyType} onChange={handleInputChange} className={`${floatingInputClasses} border-neutral-300`}>
                            {PROPERTY_TYPE_OPTIONS.map(option => (
                                <option key={option.value} value={option.value}>
                                    {t(`seller:${option.labelKey}`, option.fallback)}
                                </option>
                            ))}
                        </select>
                        <label htmlFor="propertyType" className={floatingSelectLabelClasses}>{t('seller:form.propertyType')}</label>
                    </div>
                    {listingData.propertyType === 'luxury-villa' && (
                        <div className="mt-1.5 flex items-center gap-1.5 px-2 py-1 rounded-lg bg-secondary/10 border border-secondary/30 w-fit">
                            <SoftIcon name="landmark" className="w-4 h-4 flex-shrink-0" />
                            <span className="text-[11px] font-semibold text-primary-dark">{t('seller:createListing.luxuryVillaBadge', 'Appears in Luxury Villas')}</span>
                        </div>
                    )}
                </div>
                {(listingData.propertyType === 'apartment' || listingData.propertyType === 'commercial') && (
                    <>
                        <NumberInputWithSteppers
                            label={t('seller:createListing.fields.totalFloors')}
                            value={listingData.totalFloors}
                            min={1}
                            onChange={(val) => setListingData(p => ({ ...p, totalFloors: val }))}
                            error={fieldErrors.totalFloors}
                            anchorId={fieldAnchorId('totalFloors')}
                        />
                        <NumberInputWithSteppers
                            label={t('seller:createListing.fields.floorNumber')}
                            value={listingData.floorNumber}
                            min={0}
                            max={listingData.totalFloors || 999}
                            onChange={(val) => setListingData(p => ({ ...p, floorNumber: val }))}
                            error={fieldErrors.floorNumber}
                            anchorId={fieldAnchorId('floorNumber')}
                        />
                        <div>
                            <label htmlFor="orientation" className={labelClasses}>{t('seller:createListing.advancedDetails.orientation.label')}</label>
                            <div className="relative">
                                <select
                                    id="orientation"
                                    name="orientation"
                                    value={listingData.orientation}
                                    onChange={handleInputChange}
                                    className={selectClasses}
                                >
                                    <option value="any">{t('seller:createListing.advancedDetails.orientation.notSpecified')}</option>
                                    <option value="north">{t('seller:createListing.advancedDetails.orientation.north')}</option>
                                    <option value="northEast">{t('seller:createListing.advancedDetails.orientation.northEast')}</option>
                                    <option value="east">{t('seller:createListing.advancedDetails.orientation.east')}</option>
                                    <option value="southEast">{t('seller:createListing.advancedDetails.orientation.southEast')}</option>
                                    <option value="south">{t('seller:createListing.advancedDetails.orientation.south')}</option>
                                    <option value="southWest">{t('seller:createListing.advancedDetails.orientation.southWest')}</option>
                                    <option value="west">{t('seller:createListing.advancedDetails.orientation.west')}</option>
                                    <option value="northWest">{t('seller:createListing.advancedDetails.orientation.northWest')}</option>
                                </select>
                                {chevronIcon}
                            </div>
                        </div>
                    </>
                )}
                {(listingData.propertyType === 'house' || listingData.propertyType === 'villa' || listingData.propertyType === 'luxury-villa') && (
                    <div className="md:col-span-2 flex justify-center">
                        <div className="w-full max-w-xs">
                            <NumberInputWithSteppers label={t('seller:createListing.fields.totalFloors')} value={listingData.totalFloors} min={1} onChange={(val) => setListingData(p => ({ ...p, totalFloors: val }))} error={fieldErrors.totalFloors} anchorId={fieldAnchorId('totalFloors')} />
                        </div>
                    </div>
                )}
            </fieldset>

            {/* Daily Rental Details — only for a Luxury Villa listed for rent */}
            {listingData.propertyType === 'luxury-villa' && listingData.listingType === 'rent' && (
                <fieldset className="space-y-4 p-4 rounded-2xl border border-[#FFA500]/30 bg-[#FFA500]/5">
                    <legend className="px-2 text-sm font-semibold text-[#0252CD] flex items-center gap-2">
                        <SoftIcon name="landmark" className="w-5 h-5" />
                        {t('seller:createListing.dailyRental.title', 'Daily Rental Details')}
                    </legend>

                    {/* Check-in / Check-out times */}
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label htmlFor="checkInTime" className={labelClasses}>
                                {t('seller:createListing.dailyRental.checkIn', 'Check-in Time')}
                            </label>
                            <ClockTimeInput
                                id="checkInTime"
                                error={fieldErrors.checkInTime}
                                value={listingData.checkInTime}
                                onChange={(v) => setListingData(p => ({ ...p, checkInTime: v }))}
                                className={inputBaseClasses}
                            />
                        </div>
                        <div>
                            <label htmlFor="checkOutTime" className={labelClasses}>
                                {t('seller:createListing.dailyRental.checkOut', 'Check-out Time')}
                            </label>
                            <ClockTimeInput
                                id="checkOutTime"
                                error={fieldErrors.checkOutTime}
                                value={listingData.checkOutTime}
                                onChange={(v) => setListingData(p => ({ ...p, checkOutTime: v }))}
                                className={inputBaseClasses}
                            />
                        </div>
                    </div>

                    {/* Cleaning fee + cancellation policy */}
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label htmlFor="cleaningFee" className={labelClasses}>
                                {t('seller:createListing.dailyRental.cleaningFee', 'Cleaning Fee (€)')}
                            </label>
                            <input
                                type="number"
                                id="cleaningFee"
                                name="cleaningFee"
                                min={0}
                                value={listingData.cleaningFee || ''}
                                onChange={handleInputChange}
                                className={inputBaseClasses}
                                placeholder="0"
                            />
                        </div>
                        <div>
                            <label htmlFor="cancellationPolicy" className={labelClasses}>
                                {t('seller:createListing.dailyRental.cancellationPolicy', 'Cancellation Policy')}
                            </label>
                            <div className="relative">
                                <select
                                    id="cancellationPolicy"
                                    name="cancellationPolicy"
                                    value={listingData.cancellationPolicy}
                                    onChange={handleInputChange}
                                    className={selectClasses}
                                >
                                    <option value="">{t('seller:createListing.dailyRental.selectPolicy', 'Select…')}</option>
                                    <option value="flexible">{t('seller:createListing.dailyRental.flexible', 'Flexible')}</option>
                                    <option value="moderate">{t('seller:createListing.dailyRental.moderate', 'Moderate')}</option>
                                    <option value="strict">{t('seller:createListing.dailyRental.strict', 'Strict')}</option>
                                    <option value="non-refundable">{t('seller:createListing.dailyRental.nonRefundable', 'Non-refundable')}</option>
                                </select>
                                {chevronIcon}
                            </div>
                        </div>
                    </div>

                    {/* Included services toggle row */}
                    <div>
                        <p className={labelClasses}>{t('seller:createListing.dailyRental.included', 'Included in Price')}</p>
                        <div className="flex flex-wrap gap-3 mt-2">
                            {([
                                { field: 'breakfastIncluded' as const, icon: 'kitchen' as SoftIconName, label: t('seller:createListing.dailyRental.breakfast', 'Breakfast') },
                                { field: 'towelsIncluded'    as const, icon: 'bath' as SoftIconName,    label: t('seller:createListing.dailyRental.towels',    'Towels & Linen') },
                                { field: 'parkingIncluded'   as const, icon: 'car' as SoftIconName,     label: t('seller:createListing.dailyRental.parking',   'Parking') },
                            ]).map(({ field, icon, label }) => {
                                const active = !!listingData[field];
                                return (
                                    <button
                                        key={field}
                                        type="button"
                                        onClick={() => setListingData(p => ({ ...p, [field]: !p[field] }))}
                                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium border transition-all ${
                                            active
                                                ? 'bg-[#FFA500]/15 text-[#0252CD] border-[#FFA500]'
                                                : 'bg-white text-gray-500 border-gray-200 hover:border-[#FFA500]/60 hover:text-[#0252CD]'
                                        }`}
                                    >
                                        <SoftIcon name={icon} className="w-5 h-5" />
                                        {label}
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                </fieldset>
            )}

            {/* Property Details - hide some fields for land */}
            <fieldset className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 min-w-0">
                {/* One question per attribute the chosen type actually has —
                    a garage is never asked how many living rooms it holds, and
                    a shop is asked about offices and open-plan area instead of
                    bedrooms. The list comes from the same table the write path
                    filters by, so the form cannot offer a field the database
                    would then throw away. */}
                {/* Areas lead, as they do in the type table: a villa is compared
                    on its plot and its footprint, a flat on gross vs net, before
                    either is compared on room counts. All four are measured, not
                    counted, so they take decimals — a plot really is 101.5 m². */}
                {has('landArea') && (
                    <NumberInputWithSteppers label={t('seller:createListing.fields.landArea', 'Land (m²)')} value={listingData.landArea} step={10} allowDecimals onChange={(val) => setListingData(p => ({ ...p, landArea: val }))} error={fieldErrors.landArea} anchorId={fieldAnchorId('landArea')} />
                )}
                {has('buildingArea') && (
                    <NumberInputWithSteppers label={t('seller:createListing.fields.buildingArea', 'Building (m²)')} value={listingData.buildingArea} step={10} allowDecimals onChange={(val) => setListingData(p => ({ ...p, buildingArea: val }))} error={fieldErrors.buildingArea} anchorId={fieldAnchorId('buildingArea')} />
                )}
                {has('grossArea') && (
                    <NumberInputWithSteppers label={t('seller:createListing.fields.grossArea', 'Gross (m²)')} value={listingData.grossArea} step={5} allowDecimals onChange={(val) => setListingData(p => ({ ...p, grossArea: val }))} error={fieldErrors.grossArea} anchorId={fieldAnchorId('grossArea')} />
                )}
                {has('netArea') && (
                    <NumberInputWithSteppers label={t('seller:createListing.fields.netArea', 'Net (m²)')} value={listingData.netArea} step={5} allowDecimals onChange={(val) => setListingData(p => ({ ...p, netArea: val }))} error={fieldErrors.netArea} anchorId={fieldAnchorId('netArea')} />
                )}
                {has('beds') && (
                    <NumberInputWithSteppers label={t('seller:createListing.fields.bedrooms')} value={listingData.bedrooms} onChange={(val) => setListingData(p => ({ ...p, bedrooms: val }))} error={fieldErrors.bedrooms} anchorId={fieldAnchorId('bedrooms')} />
                )}
                {has('baths') && (
                    <NumberInputWithSteppers label={t('seller:createListing.fields.bathrooms')} value={listingData.bathrooms} onChange={(val) => setListingData(p => ({ ...p, bathrooms: val }))} error={fieldErrors.bathrooms} anchorId={fieldAnchorId('bathrooms')} />
                )}
                {has('livingRooms') && (
                    <NumberInputWithSteppers label={t('seller:createListing.fields.livingRooms')} value={listingData.livingRooms} onChange={(val) => setListingData(p => ({ ...p, livingRooms: val }))} error={fieldErrors.livingRooms} anchorId={fieldAnchorId('livingRooms')} />
                )}
                {has('kitchens') && (
                    <NumberInputWithSteppers label={t('seller:createListing.fields.kitchens', 'Kitchens')} value={listingData.kitchens} onChange={(val) => setListingData(p => ({ ...p, kitchens: val }))} error={fieldErrors.kitchens} anchorId={fieldAnchorId('kitchens')} />
                )}
                {has('diningRooms') && (
                    <NumberInputWithSteppers label={t('seller:createListing.fields.diningRooms', 'Dining rooms')} value={listingData.diningRooms} onChange={(val) => setListingData(p => ({ ...p, diningRooms: val }))} error={fieldErrors.diningRooms} anchorId={fieldAnchorId('diningRooms')} />
                )}
                {has('toilets') && (
                    <NumberInputWithSteppers label={t('seller:createListing.fields.toilets', 'Toilets (WC)')} value={listingData.toilets} onChange={(val) => setListingData(p => ({ ...p, toilets: val }))} error={fieldErrors.toilets} anchorId={fieldAnchorId('toilets')} />
                )}
                {has('storageRooms') && (
                    <NumberInputWithSteppers label={t('seller:createListing.fields.storageRooms', 'Storage rooms')} value={listingData.storageRooms} onChange={(val) => setListingData(p => ({ ...p, storageRooms: val }))} error={fieldErrors.storageRooms} anchorId={fieldAnchorId('storageRooms')} />
                )}
                {has('hallways') && (
                    <NumberInputWithSteppers label={t('seller:createListing.fields.hallways', 'Hallways')} value={listingData.hallways} onChange={(val) => setListingData(p => ({ ...p, hallways: val }))} error={fieldErrors.hallways} anchorId={fieldAnchorId('hallways')} />
                )}
                {has('offices') && (
                    <NumberInputWithSteppers
                        // In a home this is the study; in business premises it is
                        // the count that describes the place.
                        label={listingData.propertyType === 'commercial'
                            ? t('seller:createListing.fields.officeRooms', 'Offices')
                            : t('seller:createListing.fields.offices', 'Office / study')}
                        value={listingData.offices}
                        onChange={(val) => setListingData(p => ({ ...p, offices: val }))}
                        error={fieldErrors.offices}
                        anchorId={fieldAnchorId('offices')}
                    />
                )}
                {has('openPlanArea') && (
                    <NumberInputWithSteppers label={t('seller:createListing.fields.openPlanArea', 'Open-plan area (m²)')} value={listingData.openPlanArea} step={5} allowDecimals onChange={(val) => setListingData(p => ({ ...p, openPlanArea: val }))} error={fieldErrors.openPlanArea} anchorId={fieldAnchorId('openPlanArea')} />
                )}
                {has('parkingType') && (
                    <div id={fieldAnchorId('parkingType')} className="min-w-0">
                        <label htmlFor="parkingType" className={`${labelClasses} ${fieldErrors.parkingType ? errorLabelClasses : ''}`}>
                            {t('seller:createListing.fields.parkingType', 'Parking type')}
                        </label>
                        <select
                            id="parkingType"
                            value={listingData.parkingType}
                            onChange={(e) => setListingData(p => ({ ...p, parkingType: e.target.value as ParkingType }))}
                            className={`${inputBaseClasses} ${fieldErrors.parkingType ? errorFieldClasses : ''}`}
                        >
                            {PARKING_TYPES.map((value) => (
                                <option key={value} value={value}>
                                    {t(`seller:parkingTypes.${value}`, PARKING_TYPE_FALLBACKS[value])}
                                </option>
                            ))}
                        </select>
                        <FieldError message={fieldErrors.parkingType} />
                    </div>
                )}
                {/* Only asked where the type has no breakdown to derive a
                    total from — a house, a parking space, a plot of land.
                    An apartment, a villa/luxury-villa and business premises
                    already ask for their own measurements above; this box
                    would only duplicate them. */}
                {!hasMeasuredBreakdown && (
                    <NumberInputWithSteppers label={t('seller:createListing.fields.area')} value={listingData.sq_meters} step={5} allowDecimals onChange={(val) => setListingData(p => ({ ...p, sq_meters: val }))} error={fieldErrors.sq_meters} anchorId={fieldAnchorId('sq_meters')} />
                )}
                {listingData.propertyType !== 'land' && (
                    <div id={fieldAnchorId('expectedCompletionYear')} className="min-w-0">
                        {/* Build status decides which year the seller is asked for:
                            a finished building has a year built, one still going
                            up has a completion year. Asking for both would invite
                            a listing that claims to be built in a year it is also
                            expected to be finished. */}
                        <span className={`${labelClasses} ${fieldErrors.expectedCompletionYear ? errorLabelClasses : ''}`}>
                            {t('seller:createListing.fields.buildStatus', 'Build status')}
                        </span>
                        <div className="flex gap-2 mb-3" role="group" aria-label={t('seller:createListing.fields.buildStatus', 'Build status')}>
                            {([
                                { value: 'ready' as const, label: t('seller:createListing.fields.statusReady', 'Ready') },
                                { value: 'under-construction' as const, label: t('seller:createListing.fields.statusUnderConstruction', 'Under construction') },
                            ]).map(({ value, label }) => {
                                const active = listingData.constructionStatus === value;
                                return (
                                    <button
                                        key={value}
                                        type="button"
                                        aria-pressed={active}
                                        onClick={() => setListingData(p => ({
                                            ...p,
                                            constructionStatus: value,
                                            // Leaving a stale completion year behind would
                                            // resurface if the seller toggled back and forth.
                                            expected_completion_year: value === 'under-construction' ? p.expected_completion_year : 0,
                                        }))}
                                        className={`flex-1 px-3 py-2 rounded-xl text-sm font-medium border transition-all ${
                                            active
                                                ? 'bg-[#FFA500]/15 text-[#0252CD] border-[#FFA500]'
                                                : 'bg-white text-gray-500 border-gray-200 hover:border-[#FFA500]/60 hover:text-[#0252CD]'
                                        }`}
                                    >
                                        {label}
                                    </button>
                                );
                            })}
                        </div>

                        {listingData.constructionStatus === 'under-construction' ? (
                            <>
                                {/* Free entry, and optional: the handover year is the
                                    seller's own estimate, so any year they choose to
                                    give is accepted and leaving it blank publishes the
                                    listing as "under construction" with no date. */}
                                <label htmlFor="expectedCompletionYear" className={`${labelClasses} ${fieldErrors.expectedCompletionYear ? errorLabelClasses : ''}`}>
                                    {t('seller:createListing.fields.expectedCompletion', 'Expected completion')}
                                    <span className="ml-1 font-normal text-gray-400">{t('seller:createListing.fields.optional', '(optional)')}</span>
                                </label>
                                <input
                                    id="expectedCompletionYear"
                                    type="number"
                                    inputMode="numeric"
                                    // A year, not a number: four digits at most, so a
                                    // slipped keypress or a pasted "20353333" cannot
                                    // become a value the form would only reject on
                                    // submit. min/max state the same bounds for the
                                    // browser's own stepper and validity UI.
                                    min={MIN_COMPLETION_YEAR}
                                    max={new Date().getFullYear() + COMPLETION_YEAR_HORIZON}
                                    value={listingData.expected_completion_year || ''}
                                    onChange={(e) => setListingData(p => ({
                                        ...p,
                                        expected_completion_year: readCompletionYearInput(e.target.value),
                                    }))}
                                    placeholder={t('seller:createListing.fields.completionYearPlaceholder', 'e.g. 2028')}
                                    className={`${inputBaseClasses} ${fieldErrors.expectedCompletionYear ? errorFieldClasses : ''}`}
                                    aria-invalid={!!fieldErrors.expectedCompletionYear}
                                />
                                <FieldError message={fieldErrors.expectedCompletionYear} />
                            </>
                        ) : (
                            <NumberInputWithSteppers label={t('seller:createListing.fields.yearBuilt')} value={listingData.year_built} max={new Date().getFullYear()} onChange={(val) => setListingData(p => ({ ...p, year_built: val }))} />
                        )}
                    </div>
                )}
                {/* A parking listing sells its spaces, so they sit with its other
                    numbers; a home's parking is asked in the section below. */}
                {parkingSpotsMode(listingData.propertyType) === 'sold' && (
                    <ParkingSpotsField
                        propertyType={listingData.propertyType}
                        spots={listingData.parking_spots}
                        area={0}
                        onChange={({ spots }) => setListingData(p => ({ ...p, parking_spots: spots }))}
                        error={fieldErrors.parking_spots}
                    />
                )}
            </fieldset>
            <ExtraSpacesSection listingData={listingData} setListingData={setListingData} fieldErrors={fieldErrors} />
        </>
    );
}, (prev, next) => (
    listingDataEqual(prev.listingData, next.listingData) &&
    // Without this the inline messages this component renders never appear:
    // a failed submit changes only `fieldErrors`, and the comparator would
    // report the props equal and skip the re-render.
    prev.fieldErrors === next.fieldErrors &&
    prev.selectedCountry === next.selectedCountry &&
    prev.selectedCity === next.selectedCity &&
    prev.availableCities === next.availableCities &&
    prev.getZoomLevel === next.getZoomLevel &&
    prev.cityData === next.cityData &&
    prev.handleCountryChange === next.handleCountryChange &&
    prev.handleCityChange === next.handleCityChange &&
    prev.handleInputChange === next.handleInputChange &&
    prev.handlePriceChange === next.handlePriceChange &&
    prev.handleMapLocationChange === next.handleMapLocationChange &&
    prev.handleMapAddressChange === next.handleMapAddressChange &&
    prev.listingId === next.listingId &&
    prev.setListingData === next.setListingData
));

export default ListingFormFields;
