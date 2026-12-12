import React from 'react';
import { useTranslation } from 'react-i18next';
import type { ListingData } from '@/src/features/seller/domain/listingForm';
import { fieldAnchorId, type FieldErrors } from '@/src/features/seller/domain/listingValidation';
import { featureScope } from '@/src/features/seller/domain/propertyFeatures';
import { TriStateCheckbox } from '../form/ListingFormControls';
import { FEATURES_NS } from './featuresProps';

type Flag = 'hasBalcony' | 'hasGarden' | 'hasElevator' | 'hasSecurity' | 'hasAirConditioning' | 'hasPool' | 'petsAllowed';

interface FeatureChecklistProps {
    listingData: ListingData;
    setListingData: React.Dispatch<React.SetStateAction<ListingData>>;
    fieldErrors: FieldErrors;
}

/** Feature checklist — the questions asked depend on the property type. */
const FeatureChecklist: React.FC<FeatureChecklistProps> = ({ listingData, setListingData, fieldErrors }) => {
    const { t } = useTranslation(FEATURES_NS);
    const { hasInterior, isLand, isParking } = featureScope(listingData.propertyType);
    const PF = 'seller:createListing.propertyFeatures';
    const set = (field: Flag) => (val: boolean | undefined) => setListingData(p => ({ ...p, [field]: val }));

    const title = isLand
        ? t(`${PF}.landFeatures`, 'Land Features')
        : isParking
            ? t(`${PF}.parkingFeatures`, 'Parking Features')
            : t(`${PF}.title`);

    return (
        <fieldset className="space-y-4 glass-fieldset">
            <h3 className="text-base font-semibold text-gray-700 mb-3">{title}</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {hasInterior && (
                    <TriStateCheckbox label={t(`${PF}.balconyTerrace`)} value={listingData.hasBalcony} onChange={set('hasBalcony')} />
                )}
                {!isParking && (
                    <TriStateCheckbox
                        label={isLand ? t(`${PF}.hasVegetation`, 'Has Vegetation/Trees') : t(`${PF}.gardenYard`)}
                        value={listingData.hasGarden}
                        onChange={set('hasGarden')}
                    />
                )}
                {hasInterior && (
                    <TriStateCheckbox
                        label={t(`${PF}.elevator`)}
                        value={listingData.hasElevator}
                        onChange={set('hasElevator')}
                        error={fieldErrors.hasElevator}
                        anchorId={fieldAnchorId('hasElevator')}
                    />
                )}
                <TriStateCheckbox
                    label={hasInterior ? t(`${PF}.securitySystem`) : t(`${PF}.fencedSecured`, 'Fenced/Secured')}
                    value={listingData.hasSecurity}
                    onChange={set('hasSecurity')}
                />
                {hasInterior && (
                    <TriStateCheckbox label={t(`${PF}.airConditioning`)} value={listingData.hasAirConditioning} onChange={set('hasAirConditioning')} />
                )}
                {!isParking && (
                    <TriStateCheckbox
                        label={isLand ? t(`${PF}.hasWaterSource`, 'Has Water Source') : t(`${PF}.swimmingPool`)}
                        value={listingData.hasPool}
                        onChange={set('hasPool')}
                    />
                )}
                {hasInterior && (
                    <TriStateCheckbox label={t(`${PF}.petsAllowed`)} value={listingData.petsAllowed} onChange={set('petsAllowed')} />
                )}
            </div>
            <p className="text-xs text-gray-400 mt-2">{t(`${PF}.hint`)}</p>
        </fieldset>
    );
};

export default FeatureChecklist;
