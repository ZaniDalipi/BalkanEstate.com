import React, { useState, useCallback, useRef, lazy, Suspense } from 'react';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { useAppContext } from '@/src/app/providers/AppContext';
import { useConversations } from '@/src/features/messaging';
import { useSavedHomes, useSavedSearches } from '@/src/features/saved';
import { SEO } from '@/src/shared/components/seo';
import Footer from '@/src/shared/components/layout/Footer';
import { AdSlot } from '@/src/features/promo';
import { lastSearchFilters } from '@/src/features/search';
import { useDeferredMount } from '@/src/shared/hooks/useDeferredMount';
import { ExplorerFallback, useExplorerShown } from '@/src/features/balkan-explorer';
import HeroSection from '../components/HeroSection';
import AppShowcaseSection from '../components/AppShowcaseSection';
import CityShowcaseSection from '../components/CityShowcaseSection';
import QuickAccessSection from '../components/QuickAccessSection';
import HomeBelowFold, { SectionFallback } from '../components/HomeBelowFold';
import { featuredPropertiesQuery } from '../queries/featuredPropertiesQuery';
import { useHomePrefetch } from '../hooks/useHomePrefetch';
import { useHomeNavigation } from '../hooks/useHomeNavigation';

const BalkanExplorerSection = lazy(() => import('@/src/features/balkan-explorer/BalkanExplorerSection.lazy'));
const RecentlyViewedSection = lazy(() => import('../components/RecentlyViewedSection'));
const HomeEventsSection = lazy(() => import('@/src/features/listing-events/HomeEventsSection.lazy'));

interface HomePageProps {
  onToggleSidebar?: () => void;
}

const HomePage: React.FC<HomePageProps> = () => {
  const { t } = useTranslation(['home', 'common']);
  const { state } = useAppContext();
  const savedHomes = useSavedHomes();
  const savedSearches = useSavedSearches();
  const [searchQuery, setSearchQuery] = useState('');
  const searchQueryRef = useRef(searchQuery);
  const nav = useHomeNavigation(useCallback(() => searchQueryRef.current, []));
  // The map's code is fetched once the page has settled, not while the hero is still painting.
  const showExplorer = useDeferredMount(true);
  // Tablets and desktops only: phones skip the map entirely (not even its code is fetched).
  const explorerShown = useExplorerShown();
  const { data: featuredProperties = [] } = useQuery(featuredPropertiesQuery);
  useHomePrefetch();

  const handleSearchChange = useCallback((value: string) => {
    setSearchQuery(value);
    searchQueryRef.current = value;
  }, []);

  const { isAuthenticated, currentUser } = state;
  const conversations = useConversations();
  const unreadMessages = conversations.reduce(
    (acc, c) => acc + (c.buyerUnreadCount || 0) + (c.sellerUnreadCount || 0),
    0,
  );

  return (
    <div className="flex flex-col min-h-screen bg-white">
      <SEO title={t('home:seo.title')} description={t('home:seo.description')} type="website" />

      {/* The gallery goes inside the hero, directly under its buttons, so it
          is on screen when the page opens. No `content-below-fold` wrapper for
          the same reason — skipping its render would delay the very images it
          exists to show. */}
      <HeroSection
        searchQuery={searchQuery}
        onSearchChange={handleSearchChange}
        onSearch={nav.onSearch}
        onNavigate={nav.onNavigate}
        belowActions={<CityShowcaseSection onNavigate={nav.onNavigate} />}
      />

      {/* "Explore the Balkans": the regional map and a compact search, straight
          under the hero's own search. Its fallback is the same height as the
          live section and already lists the ten countries as links. Not on phones. */}
      {explorerShown && (showExplorer ? (
        <Suspense fallback={<ExplorerFallback />}>
          <BalkanExplorerSection onNavigate={nav.onExplorerNavigate} />
        </Suspense>
      ) : <ExplorerFallback />)}

      {/* Ad — horizontal leaderboard between the hero's stats strip and the
          showcase, on a row of its own so it separates the two sections. */}
      <AdSlot page="home" placement="in-content" className="w-full px-3 sm:px-4 lg:px-6 my-6" showPlaceholder />

      <AppShowcaseSection onNavigate={nav.onNavigate} />

      {isAuthenticated && currentUser && (
        <QuickAccessSection
          user={currentUser}
          onNavigate={nav.onNavigate}
          savedSearchesCount={savedSearches.length}
          savedHomesCount={savedHomes.length}
          unreadMessagesCount={unreadMessages}
        />
      )}

      <Suspense fallback={<SectionFallback />}>
        <RecentlyViewedSection onPropertyClick={nav.onPropertyClick} />
      </Suspense>

      {/* Open houses this week and auctions coming up — each hidden when there are none */}
      <Suspense fallback={null}>
        <HomeEventsSection country={lastSearchFilters().country} onSeeAll={nav.onSeeUpcomingEvents} onSeeAllAuctions={nav.onSeeUpcomingAuctions} />
      </Suspense>

      <HomeBelowFold
        featuredProperties={featuredProperties}
        showSignupCta={!isAuthenticated}
        onNavigate={nav.onNavigate}
        onPropertyClick={nav.onPropertyClick}
        onCategoryClick={nav.onCategoryClick}
        onSignup={nav.openSignup}
      />

      <Footer />
    </div>
  );
};

export default HomePage;
