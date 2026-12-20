/** One question per area or count the chosen type has, then build status and parking. */
import React from 'react';
import { useTranslation } from 'react-i18next';
import { PARKING_TYPES, typeHasAttribute, type ParkingType, type TypeAttribute } from '@/shared/property/typeAttributes';
import { typeHasMeasuredBreakdown } from '@/shared/property/area';
import NumberInputWithSteppers from '../form/NumberInputWithSteppers';
import { fieldAnchorId } from '../../../domain/listingValidation';
import { inputBaseClasses, labelClasses, errorFieldClasses, errorLabelClasses } from '../form/listingFormStyles';
import { FieldError } from '../form/ListingFormControls';
import BuildStatusField from './BuildStatusField';
import { ParkingSpotsField } from '../ParkingSpotsField';
import { parkingSpotsMode } from '../../../domain/parkingSpots';
import { LISTING_FIELDS_NS, type SectionProps } from './listingFieldsProps';

/** English shown while a locale still lacks the parking-type keys. */
const PARKING_TYPE_FALLBACKS: Record<ParkingType, string> = {
    garage: 'Garage',
    underground: 'Underground',
    covered: 'Covered',
    outdoor: 'Outdoor',
};

const RoomAndAreaFields: React.FC<SectionProps> = ({ listingData, setListingData, fieldErrors }) => {
    const { t } = useTranslation(LISTING_FIELDS_NS);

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
                <BuildStatusField listingData={listingData} setListingData={setListingData} fieldErrors={fieldErrors} />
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
    );
};

export default RoomAndAreaFields;
