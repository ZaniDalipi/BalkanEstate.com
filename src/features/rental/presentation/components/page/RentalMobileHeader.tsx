import React from 'react';
import { useTranslation } from 'react-i18next';
import { optimizeImageUrl } from '@/config/mediaConfig';
import { AdjustmentsHorizontalIcon, Bars3Icon } from '@/constants';
import DefaultAvatar from '@/components/shared/DefaultAvatar';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { UniversalSearchBox } from '@/src/features/search';
import type { RentalSearchState } from './rentalPageTypes';

interface RentalMobileHeaderProps {
    search: RentalSearchState;
    onToggleSidebar: () => void;
    onOpenFilters: () => void;
}

/** The floating search bar on phones and tablets: menu, search box, filters and account. */
const RentalMobileHeader: React.FC<RentalMobileHeaderProps> = ({ search, onToggleSidebar, onOpenFilters }) => {
    const { t } = useTranslation(['rental', 'search', 'common']);
    const { isMobile, isTablet, filters, handleFilterChange, handleSelectSuggestion, handleSearch, rentalProperties, mapCentre, isAuthenticated, state } = search;

    return (
        <>
            {/* Mobile and tablet (incl. a phone held sideways): floating search
                bar overlay (matches buy page pattern). Tablets had no search or
                filters in list view: this bar was phone-only and the desktop
                header only shows in split view. */}
            {(isMobile || isTablet) && (
                <div
                    data-map-overlay
                    className="absolute top-0 left-0 right-0 z-[100] pb-2 landscape:pb-1.5 pointer-events-none"
                    style={{
                        paddingTop: 'var(--floating-search-top-pad)',
                        paddingLeft: 'calc(env(safe-area-inset-left, 0px) + 8px)',
                        // Stop short of the floating header (Subscribe / New / account) on md+.
                        paddingRight: 'max(calc(env(safe-area-inset-right, 0px) + 8px), var(--floating-header-w, 0px))',
                    }}
                >
                    <div className="pointer-events-auto w-full space-y-2">
                        <div
                            className="w-full bg-white/60 backdrop-blur-xl rounded-full p-1 flex items-center gap-0.5 sm:gap-1 border border-white/40"
                            style={{
                                boxShadow: '0 8px 32px rgba(31, 38, 135, 0.15), inset 0 0 20px rgba(255, 255, 255, 0.3)',
                            }}
                        >
                            <button
                                onClick={onToggleSidebar}
                                className="md:hidden min-h-[44px] min-w-[44px] flex items-center justify-center flex-shrink-0 rounded-full hover:bg-neutral-100 active:bg-neutral-200 transition-colors touch-manipulation focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/50"
                                aria-label={t('common:aria.openMenu')}
                            >
                                <Bars3Icon className="w-6 h-6 text-neutral-800"/>
                            </button>
                            <UniversalSearchBox
                                value={filters.query}
                                onValueChange={(value) => handleFilterChange('query', value)}
                                onSelect={handleSelectSuggestion}
                                onSubmit={handleSearch}
                                properties={rentalProperties}
                                country={filters.country !== 'any' ? filters.country : undefined}
                                near={mapCentre}
                                variant="bare"
                                className="flex-1 min-w-0"
                                placeholder={t('rental:filters.searchCity', 'Search city...')}
                                aria-label={t('rental:filters.searchCity', 'Search by city or location...')}
                            />
                            <button
                                onClick={onOpenFilters}
                                className="min-h-[44px] min-w-[44px] flex items-center justify-center flex-shrink-0 rounded-full hover:bg-neutral-100 active:bg-neutral-200 transition-colors touch-manipulation focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/50"
                                aria-label={t('common:aria.openFilters')}
                            >
                                <AdjustmentsHorizontalIcon className="w-6 h-6 text-neutral-800"/>
                            </button>
                            {isAuthenticated && state.currentUser && (
                                <button
                                    onClick={() => navigate(paths.account())}
                                    className="min-h-[44px] min-w-[44px] flex items-center justify-center flex-shrink-0 rounded-full hover:bg-neutral-100 active:bg-neutral-200 transition-colors touch-manipulation focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/50 mr-0.5"
                                    aria-label={t('common:aria.myAccount')}
                                >
                                    <div className="w-8 h-8 rounded-full overflow-hidden">
                                        {state.currentUser.avatarUrl ? (
                                            <img src={optimizeImageUrl(state.currentUser.avatarUrl, { width: 64 }) || state.currentUser.avatarUrl} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" aria-hidden="true" />
                                        ) : (
                                            <DefaultAvatar gender={state.currentUser.gender} seed={state.currentUser.id || state.currentUser.name} avatarOptions={state.currentUser.avatarOptions} />
                                        )}
                                    </div>
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};

export default RentalMobileHeader;
