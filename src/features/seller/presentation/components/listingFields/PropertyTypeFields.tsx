/** The property type, and the floors (and, for a flat or premises, orientation) it is asked for. */
import React from 'react';
import { useTranslation } from 'react-i18next';
import { PROPERTY_TYPE_OPTIONS } from '@/shared/constants/propertyTypes';
import { SoftIcon } from '@/src/shared/illustrations';
import NumberInputWithSteppers from '@/components/shared/NumberInputWithSteppers';
import { fieldAnchorId } from '../../../domain/listingValidation';
import { floatingInputClasses, floatingSelectLabelClasses, labelClasses, selectClasses } from '../form/listingFormStyles';
import { SelectChevron } from '../form/ListingFormControls';
import { LISTING_FIELDS_NS, type ListingFormFieldsProps } from './listingFieldsProps';

type Props = Pick<ListingFormFieldsProps, 'listingData' | 'setListingData' | 'fieldErrors' | 'handleInputChange'>;

const PropertyTypeFields: React.FC<Props> = ({ listingData, setListingData, fieldErrors, handleInputChange }) => {
    const { t } = useTranslation(LISTING_FIELDS_NS);
    return (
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
                            <SelectChevron />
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
    );
};

export default PropertyTypeFields;
