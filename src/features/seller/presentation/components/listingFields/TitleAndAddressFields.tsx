/** The listing's title (with a 50-character counter), the seller's own id and the address. */
import React from 'react';
import { useTranslation } from 'react-i18next';
import { fieldAnchorId } from '../../../domain/listingValidation';
import { inputBaseClasses, labelClasses, errorFieldClasses, errorLabelClasses } from '../form/listingFormStyles';
import { FieldError, RequiredMark } from '../form/ListingFormControls';
import { LISTING_FIELDS_NS, type ListingFormFieldsProps } from './listingFieldsProps';

type Props = Pick<ListingFormFieldsProps, 'listingData' | 'fieldErrors' | 'handleInputChange'>;

const TitleAndAddressFields: React.FC<Props> = ({ listingData, fieldErrors, handleInputChange }) => {
    const { t } = useTranslation(LISTING_FIELDS_NS);
    return (
        <>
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
        </>
    );
};

export default TitleAndAddressFields;
