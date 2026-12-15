import React from 'react';
import { useTranslation } from 'react-i18next';
import type { ListingData } from '@/src/features/seller/domain/listingForm';
import type { DetailSelect } from '@/src/features/seller/domain/propertyFeatures';
import { labelClasses, selectClasses } from '../form/listingFormStyles';
import { SelectChevron } from '../form/ListingFormControls';
import type { ListingPropertyFeaturesProps } from './featuresProps';
import { FEATURES_NS } from './featuresProps';

interface DetailSelectsProps {
    titleKey: string;
    hintKey: string;
    selects: readonly DetailSelect[];
    listingData: ListingData;
    onChange: ListingPropertyFeaturesProps['handleInputChange'];
}

/** A titled block of detail selects (furnishing, heating… or the land equivalents). */
const DetailSelects: React.FC<DetailSelectsProps> = ({ titleKey, hintKey, selects, listingData, onChange }) => {
    const { t } = useTranslation(FEATURES_NS);
    return (
        <fieldset className="space-y-4 glass-fieldset">
            <h3 className="text-base font-semibold text-gray-700 mb-3">{t(titleKey)}</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {selects.map(({ field, labelKey, options }) => (
                    <div key={field}>
                        <label htmlFor={field} className={labelClasses}>{t(labelKey)}</label>
                        <div className="relative">
                            <select id={field} name={field} value={listingData[field]} onChange={onChange} className={selectClasses}>
                                {options.map(([value, key]) => <option key={value} value={value}>{t(key)}</option>)}
                            </select>
                            <SelectChevron />
                        </div>
                    </div>
                ))}
            </div>
            <p className="text-xs text-gray-400 mt-2">{t(hintKey)}</p>
        </fieldset>
    );
};

export default DetailSelects;
