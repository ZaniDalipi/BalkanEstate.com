/** What a rental includes, and what it asks of tenants or guests. */
import React from 'react';
import { useTranslation } from 'react-i18next';
import type { ListingData } from '../../../domain/listingForm';
import { TagListInput } from '../form/ListingFormControls';
import { fieldSetter, LISTING_NS, type SetListingData } from './listingFormState';

type Inclusion = 'utilitiesIncluded' | 'internetIncluded' | 'breakfastIncluded' | 'towelsIncluded' | 'parkingIncluded';

const RentalInclusions: React.FC<{ listingData: ListingData; setListingData: SetListingData }> = ({ listingData, setListingData }) => {
    const { t } = useTranslation(LISTING_NS);
    const set = fieldSetter(setListingData);
    const isDaily = listingData.rentPeriod === 'daily';

    const inclusions: { key: Inclusion; label: string }[] = [
        { key: 'utilitiesIncluded', label: t('rental:form.utilitiesIncluded') },
        { key: 'internetIncluded', label: t('rental:form.internetIncluded') },
        // Daily-only inclusions
        ...(isDaily ? [
            { key: 'breakfastIncluded' as const, label: t('rental:form.breakfastIncluded', 'Breakfast') },
            { key: 'towelsIncluded' as const, label: t('rental:form.towelsIncluded', 'Towels & Linen') },
            { key: 'parkingIncluded' as const, label: t('rental:form.parkingIncluded', 'Parking') },
        ] : []),
    ];

    return (
        <>
            {/* Inclusions */}
            <div className="space-y-3">
                <h4 className="text-sm font-semibold text-gray-500">{t('rental:form.inclusions')}</h4>
                <div className="flex flex-wrap gap-4">
                    {inclusions.map(({ key, label }) => (
                        <label key={key} className="flex items-center gap-2 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={listingData[key]}
                                onChange={(e) => set(key, e.target.checked)}
                                className="rounded text-blue-500 focus:ring-blue-500/30 w-4 h-4 bg-gray-100/60 border-gray-300"
                            />
                            <span className="text-sm text-gray-600">{label}</span>
                        </label>
                    ))}
                </div>
            </div>

            {/* Tenant / Guest Requirements */}
            <div>
                <TagListInput
                    tags={listingData.tenantRequirements}
                    setTags={(tags) => set('tenantRequirements', tags)}
                    label={
                        isDaily
                            ? t('rental:form.guestRequirements', 'Guest Requirements')
                            : t('rental:form.tenantRequirements')
                    }
                />
                <p className="mt-1 text-xs text-gray-300">
                    {isDaily
                        ? t('rental:form.guestRequirementsHint', 'e.g. no parties, no smoking, ID verification required (press Enter to add)')
                        : t('rental:form.tenantRequirementsHint')}
                </p>
            </div>
        </>
    );
};

export default RentalInclusions;
