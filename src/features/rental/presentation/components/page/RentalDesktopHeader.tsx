import React from 'react';
import { useTranslation } from 'react-i18next';
import { UniversalSearchBox } from '@/src/features/search';
import { SoftIcon } from '@/src/shared/illustrations';
import RentalQuickChips from './RentalQuickChips';
import type { RentalSearchState } from './rentalPageTypes';

interface RentalDesktopHeaderProps {
    search: RentalSearchState;
    tuckListChrome: boolean;
    onCreateRental: () => void;
}

/** The list's sticky header on desktop: title and counts, the search box and the quick chips. */
const RentalDesktopHeader: React.FC<RentalDesktopHeaderProps> = ({ search, tuckListChrome, onCreateRental }) => {
    const { t } = useTranslation(['rental', 'search', 'common']);
    const { isTablet, listProperties, filters, handleFilterChange, handleSelectSuggestion, handleSearch, properties, mapCentre, matchCount } = search;

    return (
        <>
            {/* Header with city search — desktop only (mobile uses floating pill bar).
                Soft liquid-glass bar: frosted white, hairline edge, muted text. */}
            <div
                className={`hidden ${tuckListChrome || isTablet ? '' : 'lg:block'} sticky top-0 z-20 border-b border-black/[0.06]`}
                style={{ background: 'rgba(255,255,255,0.72)', backdropFilter: 'blur(20px) saturate(180%)', WebkitBackdropFilter: 'blur(20px) saturate(180%)' }}
            >
                <div className="px-4 pt-3 pb-2 landscape:pt-2 landscape:pb-1 flex items-center justify-between gap-3">
                    <div>
                        <div className="flex items-center gap-2">
                            <SoftIcon name="key" className="w-7 h-7 flex-shrink-0" />
                            <h1 className="text-lg font-semibold text-neutral-900 tracking-[-0.01em]">{t('rental:title', 'Properties for Rent')}</h1>
                        </div>
                        <p className="text-xs mt-0.5 text-neutral-500">
                            {listProperties.length > 0 ? (
                                <>
                                    <span className="font-semibold text-neutral-700">{matchCount}</span>
                                    {' '}{t('rental:propertiesFound', 'properties available')}
                                    {/* The lowest rent is only known once every match is listed. */}
                                    {matchCount === listProperties.length && listProperties.some(p => p.price) && (
                                        <> · {t('rental:from', 'from')} <span className="font-semibold text-neutral-700">€{Math.min(...listProperties.filter(p => p.price).map(p => p.price!)).toLocaleString()}</span>{t('rental:perMonth', '/mo')}</>
                                    )}
                                </>
                            ) : (
                                <span className="text-neutral-400">{t('rental:premiumCollection', 'Rentals across the Balkans')}</span>
                            )}
                        </p>
                    </div>
                    <div className="flex items-center gap-2">
                        <button
                            onClick={onCreateRental}
                            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-white bg-primary hover:bg-primary-dark transition-colors active:scale-95 whitespace-nowrap shadow-sm"
                        >
                            + {t('rental:createListing', 'List for Rent')}
                        </button>
                    </div>
                </div>

                {/* Location search — the app's one search box, so a
                    city, a village, a street address or a listing all
                    answer here exactly as they do on the buy page. */}
                <div className="px-4 pb-2">
                    <UniversalSearchBox
                        value={filters.query}
                        onValueChange={(value) => handleFilterChange('query', value)}
                        onSelect={handleSelectSuggestion}
                        onSubmit={handleSearch}
                        properties={properties}
                        country={filters.country !== 'any' ? filters.country : undefined}
                        near={mapCentre}
                        placeholder={t('rental:filters.searchCity', 'Search by location...')}
                        aria-label={t('rental:filters.searchCity', 'Search by city or location...')}
                    />
                </div>

                {/* Quick-filter chips (view type + key amenities) */}
                <RentalQuickChips filters={filters} handleFilterChange={handleFilterChange} />
            </div>
        </>
    );
};

export default RentalDesktopHeader;
