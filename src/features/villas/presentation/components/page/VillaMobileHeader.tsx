import React from 'react';
import { useTranslation } from 'react-i18next';
import { optimizeImageUrl } from '@/config/mediaConfig';
import { AdjustmentsHorizontalIcon, Bars3Icon } from '@/constants';
import DefaultAvatar from '@/components/shared/DefaultAvatar';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { NavPicture } from '@/src/shared/illustrations';
import VillaLocationBar from '../VillaLocationBar';
import type { VillaSearchState } from './villaPageTypes';

interface VillaMobileHeaderProps {
    search: VillaSearchState;
    headerRef: React.RefObject<HTMLDivElement>;
    activeFilterCount: number;
    onToggleSidebar: () => void;
    onOpenFilters: () => void;
}

/**
 * The floating search bar on phones and tablets: menu, search box, filters
 * (with the active count) and account; the "Luxury Villas" pill under it in
 * list view only (in map view it would cover the map's own controls).
 */
const VillaMobileHeader: React.FC<VillaMobileHeaderProps> = ({ search, headerRef, activeFilterCount, onToggleSidebar, onOpenFilters }) => {
    const { t } = useTranslation(['villas', 'search', 'common']);
    const { isMobile, isTablet, filters, villaProperties, handleFilterChange, handleSuggestionClick, handleSearch, isAuthenticated, state, mobileView } = search;

    return (
        <>
            {/* Mobile/Tablet floating search bar */}
            {(isMobile || isTablet) && (
                <div
                    ref={headerRef}
                    data-map-overlay
                    className="absolute top-0 left-0 right-0 z-[100] pb-2 landscape:pb-1.5 pointer-events-none"
                    style={{
                        // The same token the buy and rent pages
                        // use. The map's own controls sit at
                        // `calc(var(--floating-search-top-pad) +
                        // 60px)`, i.e. exactly under a one-row
                        // search bar — so anything that does not
                        // start at this token, or that adds a
                        // second row, lands on top of them. This
                        // page had both problems: a hardcoded 52px
                        // top and a pill below the bar.
                        paddingTop: 'var(--floating-search-top-pad)',
                        paddingLeft: 'calc(env(safe-area-inset-left, 0px) + 8px)',
                        // Stop short of the floating header (Subscribe / New / account) on md+.
                        paddingRight: 'max(calc(env(safe-area-inset-right, 0px) + 8px), var(--floating-header-w, 0px))',
                    }}
                >
                    <div className="pointer-events-auto w-full space-y-1.5">
                        {/* Search pill bar */}
                        <div
                            className="w-full bg-white/60 backdrop-blur-xl rounded-full p-1 flex items-center gap-0.5 sm:gap-1 border border-white/40"
                            style={{ boxShadow: '0 8px 32px rgba(31, 38, 135, 0.15), inset 0 0 20px rgba(255, 255, 255, 0.3)' }}
                        >
                            <button
                                onClick={onToggleSidebar}
                                className="md:hidden min-h-[44px] min-w-[44px] flex items-center justify-center flex-shrink-0 rounded-full hover:bg-neutral-100 active:bg-neutral-200 transition-colors touch-manipulation focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-secondary/50"
                                aria-label={t('common:aria.openMenu')}
                            >
                                <Bars3Icon className="w-6 h-6 text-neutral-800" />
                            </button>
                            <div className="flex-1 min-w-0">
                                <VillaLocationBar
                                    query={filters.query}
                                    properties={villaProperties}
                                    onQueryChange={(value) => handleFilterChange('query', value)}
                                    onSelectSuggestion={handleSuggestionClick}
                                    onSearch={handleSearch}
                                    variant="mobile"
                                />
                            </div>
                            {/* Filter button with active count badge */}
                            <div className="relative">
                                <button
                                    onClick={onOpenFilters}
                                    className="min-h-[44px] min-w-[44px] flex items-center justify-center flex-shrink-0 rounded-full hover:bg-neutral-100 active:bg-neutral-200 transition-colors touch-manipulation focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-secondary/50"
                                    aria-label={t('common:aria.openFilters')}
                                >
                                    <AdjustmentsHorizontalIcon className="w-6 h-6 text-neutral-800" />
                                </button>
                                {activeFilterCount > 0 && (
                                    <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] flex items-center justify-center rounded-full bg-red-500 text-white text-[10px] font-bold leading-none px-1 pointer-events-none">
                                        {activeFilterCount}
                                    </span>
                                )}
                            </div>
                            {isAuthenticated && state.currentUser && (
                                <button
                                    onClick={() => navigate(paths.account())}
                                    className="min-h-[44px] min-w-[44px] flex items-center justify-center flex-shrink-0 rounded-full hover:bg-neutral-100 active:bg-neutral-200 transition-colors touch-manipulation focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-secondary/50 mr-0.5"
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
                        {/* Luxury label pill — list view only.
                            In map view it was a second row under
                            the search bar, sitting exactly where
                            the map puts Satellite / Reset / Locate
                            / Draw, and covering them. The buy and
                            rent pages float the search bar alone
                            for that reason. Nothing is lost: the
                            filter button in the bar already
                            carries the active-filter count, and
                            the page title is in the hero above the
                            list. */}
                        <div className={`justify-center ${mobileView === 'map' ? 'hidden' : 'flex'}`}>
                            <span
                                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-white text-[11px] font-semibold backdrop-blur-sm shadow-sm"
                                style={{ background: 'var(--color-primary)' }}
                            >
                                <NavPicture name="villas" className="w-5 h-5" />
                                <span>{t('villas:title', 'Luxury Villas')}</span>
                                {activeFilterCount > 0 && (
                                    <span
                                        className="ml-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold"
                                        style={{ background: 'var(--color-villa-gold-bright)', color: 'var(--color-primary)' }}
                                    >
                                        {activeFilterCount}
                                    </span>
                                )}
                            </span>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};

export default VillaMobileHeader;
