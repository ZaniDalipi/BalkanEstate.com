import React, { useState, useCallback, useRef, useEffect, lazy, Suspense } from 'react';
import { useTranslation } from 'react-i18next';
import { useAppContext } from '@/context/AppContext';
import { useSavedHomes, useSavedSearches } from '@/src/features/saved';
import { SEO } from '@/src/components/seo';
import { Property } from '@/types';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { getProperties } from '@/src/features/properties';
import { getAllAgents } from '@/src/features/agents';
import { getAgencies } from '@/src/features/agencies';
import { getFeaturedCities } from '@/src/features/cities';
import { API_CONFIG } from '@/src/shared/constants/app.constants';
import { generatePropertySlug } from '@/utils/slug';
import HeroSection from './HeroSection';
import { shouldOpenInNewTab } from '@/shared/utils/pwa';
import AppShowcaseSection from './AppShowcaseSection';
import CityShowcaseSection from './CityShowcaseSection';
import QuickAccessSection from './QuickAccessSection';
import Footer from '@/components/shared/Footer';
import { AdSlot, SideRailAds } from '@/src/features/promo';
import { paths } from '@/src/app/router/paths';
import { navigate, localizePath } from '@/src/app/router/navigation';
import { useDeferredMount } from '@/src/shared/hooks/useDeferredMount';
import { ExplorerFallback, useExplorerShown, type ExplorerNavigateOptions } from '@/src/features/balkan-explorer';

// Lazy-load below-fold sections to reduce initial bundle
const StackedCards = lazy(() => import('@/src/components/ui/glass-cards').then(m => ({ default: m.StackedCards })));
const BalkanExplorerSection = lazy(() => import('@/src/features/balkan-explorer/BalkanExplorerSection.lazy'));
const HomeSpecialOffersSection = lazy(() => import('./HomeSpecialOffersSection'));
const RecentlyViewedSection = lazy(() => import('./RecentlyViewedSection'));
const HomeEventsSection = lazy(() => import('@/src/features/listing-events/HomeEventsSection.lazy'));
const TopAgentsSection = lazy(() => import('./TopAgentsSection'));
const TopAgenciesSection = lazy(() => import('./TopAgenciesSection'));
const CategoriesSection = lazy(() => import('./CategoriesSection'));
const PopularCitiesSection = lazy(() => import('./PopularCitiesSection'));
const BalkanVillaDestinationsSection = lazy(() => import('./BalkanVillaDestinationsSection'));
const HowItWorksSection = lazy(() => import('./HowItWorksSection'));
const CTASection = lazy(() => import('./CTASection'));
const NewsSection = lazy(() => import('./NewsSection'));
const TestimonialsSection = lazy(() => import('./TestimonialsSection'));
const HomeResidencesSection = lazy(() => import('./residences/HomeResidencesSection'));
const HomeBusinessesSection = lazy(() => import('./businesses/HomeBusinessesSection'));
const HomeProfessionalsSection = lazy(() => import('./businesses/HomeProfessionalsSection'));

const SectionFallback = () => (
  <div className="py-16 flex justify-center">
    <div className="w-8 h-8 border-2 border-slate-200 border-t-slate-500 rounded-full animate-spin" />
  </div>
);

interface HomePageProps {
  onToggleSidebar?: () => void;
}

const HomePage: React.FC<HomePageProps> = ({ onToggleSidebar }) => {
  const { t } = useTranslation(['home', 'common']);
  const { state, dispatch } = useAppContext();
  const savedHomes = useSavedHomes();
  const savedSearches = useSavedSearches();
  const [searchQuery, setSearchQuery] = useState('');
  const searchQueryRef = useRef(searchQuery);

  const queryClient = useQueryClient();
  // The map's code is fetched once the page has settled, not while the hero is still painting.
  const showExplorer = useDeferredMount(true);
  // Tablets and desktops only: phones skip the map entirely (not even its code is fetched).
  const explorerShown = useExplorerShown();

  const { data: featuredProperties = [] } = useQuery<Property[]>({
    queryKey: ['featuredProperties'],
    queryFn: async () => {
      // Fetch a reasonable pool for scoring (20 is plenty to pick 6)
      const properties = await getProperties({ sortBy: 'newest' } as any, { limit: 20 });
      const active = properties.filter(p => p.status === 'active');

      // Score each property: premium first, then ones with good images
      const TIER_SCORE: Record<string, number> = {
        premium: 100,
        highlight: 80,
        featured: 60,
        standard: 0,
      };

      const scored = active.map(p => {
        let score = 0;
        // Promotion tier is the primary sort
        if (p.isPromoted && p.promotionTier) {
          score += TIER_SCORE[p.promotionTier] || 0;
        }
        if (p.hasUrgentBadge) score += 10;
        // Favor properties with multiple images (good visuals)
        const imgCount = p.images?.length || 0;
        if (imgCount >= 5) score += 30;
        else if (imgCount >= 3) score += 20;
        else if (imgCount >= 1) score += 10;
        return { property: p, score };
      });

      scored.sort((a, b) => b.score - a.score);
      return scored.slice(0, 6).map(s => s.property);
    },
    staleTime: 5 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
    retry: 2,
  });

  // Defer non-critical section data prefetching until after initial render/LCP
  useEffect(() => {
    const opts = { staleTime: 10 * 60 * 1000, gcTime: 30 * 60 * 1000 };
    const prefetchAll = () => {
      queryClient.prefetchQuery({
        queryKey: ['topAgentsWeek'],
        queryFn: async () => {
          const { agents } = await getAllAgents();
          return agents.filter(a => a.name).sort((a, b) => (b.rating || 0) - (a.rating || 0)).slice(0, 3);
        },
        ...opts,
      });
      queryClient.prefetchQuery({
        queryKey: ['topAgenciesMonth'],
        queryFn: async () => {
          const data = await getAgencies({ limit: 3 });
          return (data.agencies || []).filter((a: any) => a.name).slice(0, 3);
        },
        ...opts,
      });
      queryClient.prefetchQuery({
        queryKey: ['featuredCities'],
        queryFn: () => getFeaturedCities(50),
        ...opts,
      });
      queryClient.prefetchQuery({
        queryKey: ['testimonials'],
        queryFn: async () => {
          const res = await fetch(`${API_CONFIG.BASE_URL}/testimonials?limit=10`);
          if (!res.ok) return [];
          const d = await res.json();
          return (d.testimonials || []).map((t: any) => ({
            id: t._id, name: t.name, avatarUrl: t.avatarUrl,
            profession: t.profession || 'User', country: t.country || '',
            rating: t.rating, quote: t.quote, source: t.source, createdAt: t.createdAt,
          }));
        },
        ...opts,
      });
      queryClient.prefetchQuery({
        queryKey: ['realEstateNews'],
        queryFn: async () => {
          const res = await fetch(`${API_CONFIG.BASE_URL}/news?limit=12`);
          if (!res.ok) return [];
          const d = await res.json();
          return d.articles || [];
        },
        ...opts,
      });
    };
    // Defer prefetching to after LCP — use requestIdleCallback or setTimeout fallback
    if ('requestIdleCallback' in window) {
      const id = requestIdleCallback(prefetchAll, { timeout: 3000 });
      return () => cancelIdleCallback(id);
    } else {
      const id = setTimeout(prefetchAll, 2000);
      return () => clearTimeout(id);
    }
  }, [queryClient]);

  const handleSearchChange = useCallback((value: string) => {
    setSearchQuery(value);
    searchQueryRef.current = value;
  }, []);

  /**
   * Open the search page for what was typed or picked.
   *
   * `focus` is the position of a place the user chose from the suggestions.
   * It is passed through rather than dropped because the search page cannot
   * always find the place again from its name alone — a business or a
   * building is known to Google and to nothing else, so re-looking it up
   * there finds nothing and the map never moves. With a position it goes
   * straight there, and the same `focusMapOnProperty` channel the
   * explore-cities screens use does the flying.
   */
  const handleSearch = useCallback((
    searchText?: string,
    focus?: { lat: number; lng: number; zoom?: number } | null,
  ) => {
    const query = (searchText ?? searchQueryRef.current).trim();
    const updatedFilters = {
      ...state.searchPageState.filters,
      query,
    };
    dispatch({
      type: 'UPDATE_SEARCH_PAGE_STATE',
      payload: {
        filters: updatedFilters,
        activeFilters: updatedFilters,
        mobileView: 'map',
        // Cleared when there is no picked place, so a plain text search does
        // not fly to wherever the last pick was.
        focusMapOnProperty: focus
          ? { lat: focus.lat, lng: focus.lng, zoom: focus.zoom, address: query }
          : null,
      },
    });
    navigate(paths.search({ q: query || undefined }), { direction: 'forward' });
  }, [dispatch, state.searchPageState.filters]);

  /**
   * Open the results the explorer built. The URL carries the whole search, so
   * the stored search state is reset to match it: a query left from an earlier
   * search would otherwise be applied on top of the new country.
   */
  const handleExplorerNavigate = useCallback((path: string, { mapFirst, filters: choice }: ExplorerNavigateOptions) => {
    const filters = {
      ...state.searchPageState.filters,
      query: choice.city,
      country: choice.countryKey ?? 'any',
      propertyType: choice.propertyType,
      listingType: choice.deal,
    };
    dispatch({
      type: 'UPDATE_SEARCH_PAGE_STATE',
      payload: { filters, activeFilters: filters, mobileView: mapFirst ? 'map' : 'list', focusMapOnProperty: null },
    });
    navigate(path, { direction: 'forward' });
  }, [dispatch, state.searchPageState.filters]);

  const handleNavigate = useCallback((path: string) => {
    navigate(path, { direction: 'forward' });
  }, []);

  const handlePropertyClick = useCallback((property: Property) => {
    const path = paths.property(generatePropertySlug(property));
    if (shouldOpenInNewTab()) {
      window.open(localizePath(path), '_blank', 'noopener,noreferrer');
    } else {
      navigate(path, { state: { property }, direction: 'up' });
    }
  }, []);

  /** Search: this week's open houses, soonest first. */
  const handleSeeUpcomingEvents = useCallback(() => {
    const filters = { ...state.searchPageState.filters, openHouseThisWeek: true, sortBy: 'events_soonest' };
    dispatch({ type: 'UPDATE_SEARCH_PAGE_STATE', payload: { filters, activeFilters: filters } });
    navigate(paths.search(), { direction: 'forward' });
  }, [state.searchPageState.filters, dispatch]);

  const handleSeeUpcomingAuctions = useCallback(() => {
    const filters = { ...state.searchPageState.filters, hasOpenHouse: null, openHouseWeekend: null, openHouseThisWeek: null, hasAuction: true, auctionWithinDays: null, sortBy: 'events_soonest' };
    dispatch({ type: 'UPDATE_SEARCH_PAGE_STATE', payload: { filters, activeFilters: filters } });
    navigate(paths.search(), { direction: 'forward' });
  }, [state.searchPageState.filters, dispatch]);

  const handleCategoryClick = useCallback((propertyType: string, listingType?: string) => {
    const filters = { ...state.searchPageState.filters };
    if (propertyType !== 'any') {
      filters.propertyType = propertyType as any;
    }
    if (listingType) {
      filters.listingType = listingType as any;
    }
    dispatch({
      type: 'UPDATE_SEARCH_PAGE_STATE',
      payload: { filters, activeFilters: filters },
    });
    navigate(listingType === 'rent' ? paths.rentals() : paths.search(), { direction: 'forward' });
  }, [dispatch, state.searchPageState]);

  const isAuthenticated = state.isAuthenticated;
  const currentUser = state.currentUser;

  return (
    <div className="flex flex-col min-h-screen bg-white">
      <SEO
        title={t('home:seo.title')}
        description={t('home:seo.description')}
        type="website"
      />

      {/* The gallery goes inside the hero, directly under its buttons, so it
          is on screen when the page opens. No `content-below-fold` wrapper for
          the same reason — skipping its render would delay the very images it
          exists to show. */}
      <HeroSection
        searchQuery={searchQuery}
        onSearchChange={handleSearchChange}
        onSearch={handleSearch}
        onNavigate={handleNavigate}
        belowActions={<CityShowcaseSection onNavigate={handleNavigate} />}
      />

      {/* "Explore the Balkans": the regional map and a compact search, straight
          under the hero's own search. Its fallback is the same height as the
          live section and already lists the ten countries as links. Not on phones. */}
      {explorerShown && (showExplorer ? (
        <Suspense fallback={<ExplorerFallback />}>
          <BalkanExplorerSection onNavigate={handleExplorerNavigate} />
        </Suspense>
      ) : <ExplorerFallback />)}

      {/* Ad — horizontal leaderboard between the hero's stats strip and the
          showcase, on a row of its own so it separates the two sections
          rather than sitting across either. */}
      <AdSlot page="home" placement="in-content" className="w-full px-3 sm:px-4 lg:px-6 my-6" showPlaceholder />

      <AppShowcaseSection onNavigate={handleNavigate} />

      {isAuthenticated && currentUser && (
        <QuickAccessSection
          user={currentUser}
          onNavigate={handleNavigate}
          savedSearchesCount={savedSearches.length}
          savedHomesCount={savedHomes.length}
          unreadMessagesCount={state.conversations.reduce(
            (acc, c) => acc + (c.buyerUnreadCount || 0) + (c.sellerUnreadCount || 0),
            0
          )}
        />
      )}

      <Suspense fallback={<SectionFallback />}>
        <RecentlyViewedSection onPropertyClick={handlePropertyClick} />
      </Suspense>

      {/* Open houses this week and auctions coming up — each hidden when there are none */}
      <Suspense fallback={null}>
        <HomeEventsSection country={state.searchPageState.filters.country} onSeeAll={handleSeeUpcomingEvents} onSeeAllAuctions={handleSeeUpcomingAuctions} />
      </Suspense>

      <div className="content-below-fold">
        <Suspense fallback={<SectionFallback />}>
          <StackedCards
            properties={featuredProperties}
            onPropertyClick={handlePropertyClick}
            onViewAll={() => handleNavigate('/search')}
          />
        </Suspense>
      </div>

      {/* Just below the featured listings: new residences (a scroll stack),
          the business directory and its featured professionals. */}
      <div className="content-below-fold">
        <Suspense fallback={<SectionFallback />}>
          <HomeResidencesSection />
        </Suspense>
      </div>
      <div className="content-below-fold">
        <Suspense fallback={<SectionFallback />}>
          <HomeBusinessesSection />
        </Suspense>
      </div>
      <div className="content-below-fold">
        <Suspense fallback={<SectionFallback />}>
          <HomeProfessionalsSection />
        </Suspense>
      </div>

      <div className="content-below-fold">
        <Suspense fallback={<SectionFallback />}>
          <HomeSpecialOffersSection onNavigate={handleNavigate} />
        </Suspense>
      </div>

      <div className="content-below-fold">
        <SideRailAds page="home">
          <Suspense fallback={<SectionFallback />}>
            <TopAgentsSection />
          </Suspense>
        </SideRailAds>
      </div>

      <div className="content-below-fold">
        <SideRailAds page="home">
          <Suspense fallback={<SectionFallback />}>
            <TopAgenciesSection />
          </Suspense>
        </SideRailAds>
      </div>

      {/* A second banner partway down the page. It matters most on phones and
          tablets, which are never wide enough for the side rails above and
          would otherwise carry a single ad across the whole home page — but it
          is in the flow, so every width gets it. */}
      <AdSlot page="home" placement="in-content" index={1} className="w-full px-3 sm:px-4 lg:px-6 my-6" />

      <div className="content-below-fold">
        <Suspense fallback={<SectionFallback />}>
          <CategoriesSection onCategoryClick={handleCategoryClick} onNavigate={handleNavigate} />
        </Suspense>
      </div>

      <div className="content-below-fold">
        <Suspense fallback={<SectionFallback />}>
          <BalkanVillaDestinationsSection onNavigate={handleNavigate} />
        </Suspense>
      </div>

      <div className="content-below-fold">
        <Suspense fallback={<SectionFallback />}>
          <PopularCitiesSection onNavigate={handleNavigate} />
        </Suspense>
      </div>

      <div className="content-below-fold">
        <Suspense fallback={<SectionFallback />}>
          <NewsSection />
        </Suspense>
      </div>

      <div className="content-below-fold">
        <Suspense fallback={<SectionFallback />}>
          <HowItWorksSection onLearnMore={() => handleNavigate('/how-it-works')} />
        </Suspense>
      </div>

      <div className="content-below-fold">
        <Suspense fallback={<SectionFallback />}>
          <TestimonialsSection />
        </Suspense>
      </div>

      {!isAuthenticated && (
        <div className="content-below-fold">
          <Suspense fallback={<SectionFallback />}>
            <CTASection
              onListProperty={() => {
                dispatch({ type: 'TOGGLE_AUTH_MODAL', payload: { isOpen: true, view: 'signup' } });
              }}
              onJoinAsAgent={() => {
                dispatch({ type: 'TOGGLE_AUTH_MODAL', payload: { isOpen: true, view: 'signup' } });
              }}
            />
          </Suspense>
        </div>
      )}

      <Footer />
    </div>
  );
};

export default HomePage;
