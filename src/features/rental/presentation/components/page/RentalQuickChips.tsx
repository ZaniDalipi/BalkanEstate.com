import React from 'react';
import { SoftIcon, type SoftIconName } from '@/src/shared/illustrations';
import type { RentalSearchState } from './rentalPageTypes';

interface RentalQuickChipsProps {
    filters: RentalSearchState['filters'];
    handleFilterChange: RentalSearchState['handleFilterChange'];
}

/** One-tap filters under the desktop search box: views, key amenities and bedrooms. */
const RentalQuickChips: React.FC<RentalQuickChipsProps> = ({ filters, handleFilterChange }) => {
    return (
        <>
            {/* Quick-filter chips (view type + key amenities) */}
            <div className="px-4 pb-3 flex items-center gap-1.5 overflow-x-auto scrollbar-none">
                {[
                    { icon: 'mountain' as SoftIconName, label: 'Mountain', field: 'viewType' as const, value: 'mountain' as const },
                    { icon: 'sea' as SoftIconName, label: 'Sea View', field: 'viewType' as const, value: 'sea' as const },
                    { icon: 'tree' as SoftIconName, label: 'Lake / Forest', field: 'viewType' as const, value: 'park' as const },
                    { icon: 'city' as SoftIconName, label: 'City View', field: 'viewType' as const, value: 'city' as const },
                    { icon: 'pool' as SoftIconName, label: 'Pool', field: 'hasPool' as const, value: true },
                    { icon: 'leaf' as SoftIconName, label: 'Garden', field: 'hasGarden' as const, value: true },
                    { icon: 'spa' as SoftIconName, label: 'Sauna', field: 'amenities' as const, value: 'sauna' },
                    { icon: 'wine' as SoftIconName, label: 'Wine Cellar', field: 'amenities' as const, value: 'wine cellar' },
                    { icon: 'sunrise' as SoftIconName, label: 'Panoramic', field: 'amenities' as const, value: 'panoramic view' },
                ].map((chip) => {
                    const isActive = chip.field === 'amenities'
                        ? (filters.amenities || []).includes(chip.value as string)
                        : (filters as unknown as Record<string, unknown>)[chip.field] === chip.value;
                    return (
                        <button
                            key={chip.label}
                            onClick={() => {
                                if (chip.field === 'amenities') {
                                    const current = filters.amenities || [];
                                    handleFilterChange('amenities', isActive
                                        ? current.filter((a: string) => a !== chip.value)
                                        : [...current, chip.value as string]
                                    );
                                } else if (chip.field === 'viewType') {
                                    handleFilterChange('viewType', isActive ? 'any' : chip.value);
                                } else {
                                    handleFilterChange(chip.field, isActive ? null : chip.value);
                                }
                            }}
                            className={`flex-shrink-0 inline-flex items-center gap-1 pl-1.5 pr-3 py-1 rounded-full text-xs font-semibold border transition-all whitespace-nowrap ${
                                isActive
                                    ? 'bg-primary/10 text-primary border-primary/40'
                                    : 'bg-black/[0.03] text-neutral-500 border-black/[0.07] hover:border-primary/30 hover:text-primary'
                            }`}
                        >
                            <SoftIcon name={chip.icon} className="w-4 h-4 flex-shrink-0" />{chip.label}
                        </button>
                    );
                })}
                {/* Beds quick filter */}
                {[null, 3, 5].map((beds, idx) => {
                    const label = beds === null ? 'Any' : `${beds}+`;
                    const isActive = (filters.beds ?? null) === beds;
                    return (
                        <button
                            key={`beds-${idx}`}
                            onClick={() => handleFilterChange('beds', beds)}
                            className={`flex-shrink-0 px-3 py-1 rounded-full text-xs font-semibold border transition-all whitespace-nowrap ${
                                isActive
                                    ? 'bg-primary/10 text-primary border-primary/40'
                                    : 'bg-black/[0.03] text-neutral-500 border-black/[0.07] hover:border-primary/30 hover:text-primary'
                            }`}
                        >
                            {label === 'Any' ? label : <span className="inline-flex items-center gap-1"><SoftIcon name="bed" className="w-4 h-4" />{label}</span>}
                        </button>
                    );
                })}
            </div>
        </>
    );
};

export default RentalQuickChips;
