import React from 'react';
import { useTranslation } from 'react-i18next';
import { Filters } from '@/types';
import { BALKAN_COUNTRIES } from '@/src/shared/geo/countries';
import { getCurrencySymbol } from '@/utils/currency';
import { Button } from '@/components/ui/liquid-glass-button';
import ListingStatusToggle from '@/src/components/shared/ListingStatusToggle';
import { SoftIcon } from '@/src/shared/illustrations';
import { bedroomOptionLabel } from '@/utils/bedroomFilter';

interface RentalFiltersProps {
    filters: Filters;
    onFilterChange: (key: keyof Filters, value: any) => void;
    onSearch: () => void;
    onReset: () => void;
    onSaveSearch?: () => void;
    isSaving?: boolean;
    compact?: boolean;
    /** Leave out Reset / Save / Search — the page renders them outside a folding panel. */
    hideActions?: boolean;
}

const RentalFilters: React.FC<RentalFiltersProps> = ({ filters, onFilterChange, onSearch, onReset, onSaveSearch, isSaving, compact, hideActions }) => {
    const { t } = useTranslation(['rental', 'seller', 'common']);
    const currencySymbol = getCurrencySymbol(BALKAN_COUNTRIES[filters.country]?.name ?? '');

    const selectClasses = 'glass-select block w-full text-xs px-2 py-1.5';
    const inputClasses = 'glass-input block w-full text-xs px-2 py-1.5';
    const labelClasses = 'block text-[11px] font-medium text-gray-400 mb-0.5 uppercase tracking-wide';
    const statusLabels = {
        available: t('rental:filters.statusAvailable', 'Available'),
        closed: t('rental:filters.statusRented', 'Rented'),
        all: t('rental:filters.statusBoth', 'Both'),
    };

    if (compact) {
        // Compact horizontal layout for desktop sidebar
        return (
            <div className="px-3 py-2 space-y-2">
                {/* Row 1: Country + Property Type */}
                <div className="grid grid-cols-2 gap-2">
                    <div>
                        <label className={`${labelClasses} flex items-center gap-1`}><SoftIcon name="globe" className="w-4 h-4 flex-shrink-0" />{t('rental:filters.country')}</label>
                        <select value={filters.country} onChange={(e) => onFilterChange('country', e.target.value)} className={selectClasses}>
                            <option value="any">{t('rental:filters.allCountries')}</option>
                            {Object.entries(BALKAN_COUNTRIES).map(([key, { name }]) => <option key={key} value={key}>{name}</option>)}
                        </select>
                    </div>
                    <div>
                        <label className={`${labelClasses} flex items-center gap-1`}><SoftIcon name="home" className="w-4 h-4 flex-shrink-0" />{t('rental:filters.propertyType')}</label>
                        <select value={filters.propertyType} onChange={(e) => onFilterChange('propertyType', e.target.value)} className={selectClasses}>
                            <option value="any">{t('rental:filters.allTypes')}</option>
                            <option value="apartment">{t('seller:propertyTypes.apartment')}</option>
                            <option value="house">{t('seller:propertyTypes.house')}</option>
                            <option value="villa">{t('seller:propertyTypes.villa')}</option>
                            <option value="other">{t('seller:propertyTypes.other')}</option>
                        </select>
                    </div>
                </div>

                {/* Row 2: Price + Beds + Baths */}
                <div className="grid grid-cols-4 gap-1.5">
                    <div>
                        <label className={`${labelClasses} flex items-center gap-1`}><SoftIcon name="cash" className="w-4 h-4 flex-shrink-0" />{t('rental:filters.minRent')}</label>
                        <div className="relative">
                            <span className="absolute left-1.5 top-1/2 -translate-y-1/2 text-[11px] text-gray-400">{currencySymbol}</span>
                            <input type="number" placeholder="0" value={filters.minPrice ?? ''} onChange={(e) => onFilterChange('minPrice', e.target.value ? Number(e.target.value) : null)} className={`${inputClasses} pl-5`} />
                        </div>
                    </div>
                    <div>
                        <label className={`${labelClasses} flex items-center gap-1`}><SoftIcon name="cash" className="w-4 h-4 flex-shrink-0" />{t('rental:filters.maxRent')}</label>
                        <div className="relative">
                            <span className="absolute left-1.5 top-1/2 -translate-y-1/2 text-[11px] text-gray-400">{currencySymbol}</span>
                            <input type="number" placeholder={t('rental:filters.noLimit')} value={filters.maxPrice ?? ''} onChange={(e) => onFilterChange('maxPrice', e.target.value ? Number(e.target.value) : null)} className={`${inputClasses} pl-5`} />
                        </div>
                    </div>
                    <div>
                        <label className={`${labelClasses} flex items-center gap-1`}><SoftIcon name="bed" className="w-4 h-4 flex-shrink-0" />{t('rental:filters.minBeds')}</label>
                        <select value={filters.beds ?? ''} onChange={(e) => onFilterChange('beds', e.target.value ? Number(e.target.value) : null)} className={selectClasses}>
                            <option value="">{t('common:any')}</option>
                            {[1, 2, 3, 4, 5].map(n => <option key={n} value={n}>{bedroomOptionLabel(n, filters)}</option>)}
                        </select>
                    </div>
                    <div>
                        <label className={`${labelClasses} flex items-center gap-1`}><SoftIcon name="bath" className="w-4 h-4 flex-shrink-0" />{t('rental:filters.minBaths')}</label>
                        <select value={filters.baths ?? ''} onChange={(e) => onFilterChange('baths', e.target.value ? Number(e.target.value) : null)} className={selectClasses}>
                            <option value="">{t('common:any')}</option>
                            {[1, 2, 3, 4].map(n => <option key={n} value={n}>{n}+</option>)}
                        </select>
                    </div>
                </div>

                {/* Row 3: Furnishing + Sort */}
                <div className="grid grid-cols-2 gap-2">
                    <div>
                        <label className={`${labelClasses} flex items-center gap-1`}><SoftIcon name="sofa" className="w-4 h-4 flex-shrink-0" />{t('rental:filters.furnishing')}</label>
                        <select value={filters.furnishing} onChange={(e) => onFilterChange('furnishing', e.target.value)} className={selectClasses}>
                            <option value="any">{t('common:any')}</option>
                            <option value="furnished">{t('rental:furnishing.furnished')}</option>
                            <option value="semi-furnished">{t('rental:furnishing.semi-furnished')}</option>
                            <option value="unfurnished">{t('rental:furnishing.unfurnished')}</option>
                        </select>
                    </div>
                    <div>
                        <label className={`${labelClasses} flex items-center gap-1`}><SoftIcon name="sliders" className="w-4 h-4 flex-shrink-0" />{t('rental:filters.sortBy')}</label>
                        <select value={filters.sortBy} onChange={(e) => onFilterChange('sortBy', e.target.value)} className={selectClasses}>
                            <option value="newest">{t('rental:filters.newest')}</option>
                            <option value="price_asc">{t('rental:filters.priceLow')}</option>
                            <option value="price_desc">{t('rental:filters.priceHigh')}</option>
                            <option value="sqft_desc">{t('rental:filters.sqftHigh')}</option>
                        </select>
                    </div>
                </div>

                {/* Available / rented — homes that are let stay as the area's rent history */}
                <ListingStatusToggle
                    value={filters.saleStatus}
                    onChange={(value) => onFilterChange('saleStatus', value)}
                    label={t('rental:filters.status', 'Show')}
                    optionLabels={statusLabels}
                    showLabel={false}
                />

                {/* Row 4: Checkboxes + Actions */}
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        {[
                            { key: 'petsAllowed' as keyof Filters, label: t('rental:filters.petsAllowed'), icon: 'paw' as const },
                            { key: 'hasBalcony' as keyof Filters, label: t('rental:filters.hasBalcony'), icon: 'balcony' as const },
                            { key: 'hasAirConditioning' as keyof Filters, label: t('rental:filters.acShort'), icon: 'snowflake' as const },
                            { key: 'hasElevator' as keyof Filters, label: t('rental:filters.hasElevator'), icon: 'elevator' as const },
                        ].map(({ key, label, icon }) => (
                            <label key={key} className="flex items-center gap-1 text-[11px] text-gray-400 cursor-pointer whitespace-nowrap">
                                <input
                                    type="checkbox"
                                    checked={(filters as any)[key] === true}
                                    onChange={(e) => onFilterChange(key, e.target.checked ? true : null)}
                                    className="rounded text-blue-500 focus:ring-blue-500/30 w-3 h-3 bg-gray-100/60 border-gray-300"
                                />
                                <SoftIcon name={icon} className="w-3.5 h-3.5" />
                                {label}
                            </label>
                        ))}
                    </div>
                    {!hideActions && <div className="flex items-center gap-2">
                        <button onClick={onReset} className="text-[11px] text-gray-400 hover:text-gray-600 py-1.5 transition-colors whitespace-nowrap">
                            {t('rental:filters.reset')}
                        </button>
                        {onSaveSearch && (
                            <button
                                onClick={onSaveSearch}
                                disabled={isSaving}
                                className="text-[11px] text-primary hover:text-primary-dark py-1.5 px-2 border border-primary/30 rounded-lg transition-colors whitespace-nowrap disabled:opacity-50"
                            >
                                {isSaving ? t('search:saving', 'Saving...') : t('search:saveSearch', 'Save Search')}
                            </button>
                        )}
                        <Button variant="cool" size="sm" onClick={() => onSearch()} className="text-xs font-semibold whitespace-nowrap rounded-xl">
                            {t('rental:filters.search')}
                        </Button>
                    </div>}
                </div>
            </div>
        );
    }

    // Full layout for mobile modal
    return (
        <div className="space-y-3 p-4">
            {/* Country */}
            <div>
                <label className="flex items-center gap-1.5 text-xs font-medium text-gray-400 mb-1"><SoftIcon name="globe" className="w-5 h-5 flex-shrink-0" />{t('rental:filters.country')}</label>
                <select value={filters.country} onChange={(e) => onFilterChange('country', e.target.value)} className={selectClasses}>
                    <option value="any">{t('rental:filters.allCountries')}</option>
                    {Object.entries(BALKAN_COUNTRIES).map(([key, { name }]) => <option key={key} value={key}>{name}</option>)}
                </select>
            </div>

            {/* Price Range */}
            <div className="grid grid-cols-2 gap-2">
                <div>
                    <label className="flex items-center gap-1.5 text-xs font-medium text-gray-400 mb-1"><SoftIcon name="cash" className="w-5 h-5 flex-shrink-0" />{t('rental:filters.minRent')}</label>
                    <div className="relative">
                        <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-gray-400">{currencySymbol}</span>
                        <input type="number" placeholder="0" value={filters.minPrice ?? ''} onChange={(e) => onFilterChange('minPrice', e.target.value ? Number(e.target.value) : null)} className={`${inputClasses} pl-6`} />
                    </div>
                </div>
                <div>
                    <label className="flex items-center gap-1.5 text-xs font-medium text-gray-400 mb-1"><SoftIcon name="cash" className="w-5 h-5 flex-shrink-0" />{t('rental:filters.maxRent')}</label>
                    <div className="relative">
                        <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-gray-400">{currencySymbol}</span>
                        <input type="number" placeholder={t('rental:filters.noLimit')} value={filters.maxPrice ?? ''} onChange={(e) => onFilterChange('maxPrice', e.target.value ? Number(e.target.value) : null)} className={`${inputClasses} pl-6`} />
                    </div>
                </div>
            </div>

            {/* Property Type */}
            <div>
                <label className="flex items-center gap-1.5 text-xs font-medium text-gray-400 mb-1"><SoftIcon name="home" className="w-5 h-5 flex-shrink-0" />{t('rental:filters.propertyType')}</label>
                <select value={filters.propertyType} onChange={(e) => onFilterChange('propertyType', e.target.value)} className={selectClasses}>
                    <option value="any">{t('rental:filters.allTypes')}</option>
                    <option value="apartment">{t('seller:propertyTypes.apartment')}</option>
                    <option value="house">{t('seller:propertyTypes.house')}</option>
                    <option value="villa">{t('seller:propertyTypes.villa')}</option>
                    <option value="other">{t('seller:propertyTypes.other')}</option>
                </select>
            </div>

            {/* Beds & Baths */}
            <div className="grid grid-cols-2 gap-2">
                <div>
                    <label className="flex items-center gap-1.5 text-xs font-medium text-gray-400 mb-1"><SoftIcon name="bed" className="w-5 h-5 flex-shrink-0" />{t('rental:filters.minBeds')}</label>
                    <select value={filters.beds ?? ''} onChange={(e) => onFilterChange('beds', e.target.value ? Number(e.target.value) : null)} className={selectClasses}>
                        <option value="">{t('common:any')}</option>
                        {[1, 2, 3, 4, 5].map(n => <option key={n} value={n}>{bedroomOptionLabel(n, filters)}</option>)}
                    </select>
                </div>
                <div>
                    <label className="flex items-center gap-1.5 text-xs font-medium text-gray-400 mb-1"><SoftIcon name="bath" className="w-5 h-5 flex-shrink-0" />{t('rental:filters.minBaths')}</label>
                    <select value={filters.baths ?? ''} onChange={(e) => onFilterChange('baths', e.target.value ? Number(e.target.value) : null)} className={selectClasses}>
                        <option value="">{t('common:any')}</option>
                        {[1, 2, 3, 4].map(n => <option key={n} value={n}>{n}+</option>)}
                    </select>
                </div>
            </div>

            {/* Furnishing */}
            <div>
                <label className="flex items-center gap-1.5 text-xs font-medium text-gray-400 mb-1"><SoftIcon name="sofa" className="w-5 h-5 flex-shrink-0" />{t('rental:filters.furnishing')}</label>
                <select value={filters.furnishing} onChange={(e) => onFilterChange('furnishing', e.target.value)} className={selectClasses}>
                    <option value="any">{t('common:any')}</option>
                    <option value="furnished">{t('rental:furnishing.furnished')}</option>
                    <option value="semi-furnished">{t('rental:furnishing.semi-furnished')}</option>
                    <option value="unfurnished">{t('rental:furnishing.unfurnished')}</option>
                </select>
            </div>

            {/* Boolean Filters */}
            <div className="flex flex-wrap gap-2">
                <label className="flex items-center gap-1.5 text-xs text-gray-400 cursor-pointer">
                    <input type="checkbox" checked={filters.petsAllowed === true} onChange={(e) => onFilterChange('petsAllowed', e.target.checked ? true : null)} className="rounded text-blue-500 focus:ring-blue-500/30 bg-gray-100/60 border-gray-300" />
                    <SoftIcon name="paw" className="w-4 h-4" />
                    {t('rental:filters.petsAllowed')}
                </label>
                <label className="flex items-center gap-1.5 text-xs text-gray-400 cursor-pointer">
                    <input type="checkbox" checked={filters.hasBalcony === true} onChange={(e) => onFilterChange('hasBalcony', e.target.checked ? true : null)} className="rounded text-blue-500 focus:ring-blue-500/30 bg-gray-100/60 border-gray-300" />
                    <SoftIcon name="balcony" className="w-4 h-4" />
                    {t('rental:filters.hasBalcony')}
                </label>
                <label className="flex items-center gap-1.5 text-xs text-gray-400 cursor-pointer">
                    <input type="checkbox" checked={filters.hasAirConditioning === true} onChange={(e) => onFilterChange('hasAirConditioning', e.target.checked ? true : null)} className="rounded text-blue-500 focus:ring-blue-500/30 bg-gray-100/60 border-gray-300" />
                    <SoftIcon name="snowflake" className="w-4 h-4" />
                    {t('rental:filters.airConditioning')}
                </label>
                <label className="flex items-center gap-1.5 text-xs text-gray-400 cursor-pointer">
                    <input type="checkbox" checked={filters.hasElevator === true} onChange={(e) => onFilterChange('hasElevator', e.target.checked ? true : null)} className="rounded text-blue-500 focus:ring-blue-500/30 bg-gray-100/60 border-gray-300" />
                    <SoftIcon name="elevator" className="w-4 h-4" />
                    {t('rental:filters.hasElevator')}
                </label>
            </div>

            {/* Available / rented */}
            <ListingStatusToggle
                value={filters.saleStatus}
                onChange={(value) => onFilterChange('saleStatus', value)}
                label={t('rental:filters.status', 'Show')}
                optionLabels={statusLabels}
                hint={t('rental:filters.statusHint', 'Rented homes show the rent they were let for — open one to compare rents around it.')}
            />

            {/* Sort */}
            <div>
                <label className="flex items-center gap-1.5 text-xs font-medium text-gray-400 mb-1"><SoftIcon name="sliders" className="w-5 h-5 flex-shrink-0" />{t('rental:filters.sortBy')}</label>
                <select value={filters.sortBy} onChange={(e) => onFilterChange('sortBy', e.target.value)} className={selectClasses}>
                    <option value="newest">{t('rental:filters.newest')}</option>
                    <option value="price_asc">{t('rental:filters.priceLow')}</option>
                    <option value="price_desc">{t('rental:filters.priceHigh')}</option>
                    <option value="sqft_desc">{t('rental:filters.sqftHigh')}</option>
                </select>
            </div>

            {/* Actions */}
            <div className="flex gap-2 pt-1">
                <Button variant="cool" onClick={() => onSearch()} className="flex-1 text-sm font-semibold rounded-xl">
                    {t('rental:filters.search')}
                </Button>
                {onSaveSearch && (
                    <button
                        onClick={onSaveSearch}
                        disabled={isSaving}
                        className="flex-1 py-2.5 px-4 border border-primary text-primary rounded-xl text-sm font-semibold bg-white hover:bg-primary/5 transition-colors disabled:opacity-50"
                    >
                        {isSaving ? t('search:saving', 'Saving...') : t('search:saveSearch', 'Save Search')}
                    </button>
                )}
                <button onClick={onReset} className="text-sm text-gray-400 hover:text-gray-600 py-2 px-3 transition-colors">
                    {t('rental:filters.reset')}
                </button>
            </div>
        </div>
    );
};

export default RentalFilters;
