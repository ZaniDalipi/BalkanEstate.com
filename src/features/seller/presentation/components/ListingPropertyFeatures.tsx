import React, { memo } from 'react';
import { useTranslation } from 'react-i18next';
import { TagListInput } from '@/src/features/seller/presentation/components/form/ListingFormControls';
import { INTERIOR_SELECTS, LAND_SELECTS, featureScope, toggleAmenity } from '@/src/features/seller/domain/propertyFeatures';
import QuickAmenities from './listingFeatures/QuickAmenities';
import FeatureChecklist from './listingFeatures/FeatureChecklist';
import DetailSelects from './listingFeatures/DetailSelects';
import { FEATURES_NS, propertyFeaturesEqual, type ListingPropertyFeaturesProps } from './listingFeatures/featuresProps';

/**
 * The features step of the listing form: special features, materials and
 * amenities, the feature checklist, and the detail selects — all chosen by
 * property type. Memoized on the fields it shows (see `propertyFeaturesEqual`).
 */
const ListingPropertyFeatures: React.FC<ListingPropertyFeaturesProps> = memo(({
    listingData,
    setListingData,
    handleInputChange,
    fieldErrors,
}) => {
    const { t } = useTranslation(FEATURES_NS);
    const { hasInterior } = featureScope(listingData.propertyType);

    return (
        <>
            {/* Special Features, Materials & Amenities */}
            <fieldset><TagListInput label={t('seller:createListing.fields.specialFeatures')} tags={listingData.specialFeatures} setTags={(tags) => setListingData(p => ({ ...p, specialFeatures: tags }))} /></fieldset>
            <fieldset><TagListInput label={t('seller:createListing.fields.materials')} tags={listingData.materials} setTags={(tags) => setListingData(p => ({ ...p, materials: tags }))} /></fieldset>
            <fieldset>
                <TagListInput
                    label={t('seller:createListing.fields.amenities')}
                    tags={listingData.amenities}
                    setTags={(tags) => setListingData(p => ({ ...p, amenities: tags }))}
                />
                <p className="text-xs text-gray-400 mt-1">{t('seller:createListing.fields.amenitiesHint')}</p>
                <QuickAmenities
                    amenities={listingData.amenities}
                    onToggle={(tag) => setListingData(p => ({ ...p, amenities: toggleAmenity(p.amenities, tag) }))}
                />
            </fieldset>

            <FeatureChecklist listingData={listingData} setListingData={setListingData} fieldErrors={fieldErrors} />

            {/* Furnishing, heating and condition — only meaningful with an interior */}
            {hasInterior ? (
                <DetailSelects
                    titleKey="seller:createListing.advancedDetails.title"
                    hintKey="seller:createListing.advancedDetails.hint"
                    selects={INTERIOR_SELECTS}
                    listingData={listingData}
                    onChange={handleInputChange}
                />
            ) : (
                <DetailSelects
                    titleKey="seller:createListing.landDetails.title"
                    hintKey="seller:createListing.landDetails.hint"
                    selects={LAND_SELECTS}
                    listingData={listingData}
                    onChange={handleInputChange}
                />
            )}
        </>
    );
}, propertyFeaturesEqual);

export default ListingPropertyFeatures;
