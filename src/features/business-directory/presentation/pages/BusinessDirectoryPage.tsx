import React, { lazy, Suspense, useState, useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { useSearchParams } from 'react-router-dom';
import { useAppContext } from '@/context/AppContext';
import type { BusinessListing } from '@/src/shared/types/businessListing.types';
import { AdSlot } from '@/src/features/promo';
import { goBack, navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { generateBusinessSlug } from '@/utils/slug';
import Footer from '@/components/shared/Footer';
import { useBusinessListings } from '../hooks';
import { useDirectoryResults } from '../hooks/useDirectoryResults';
import { useVoiceSearch } from '../hooks/useVoiceSearch';
import { useOffscreen } from '../hooks/useOffscreen';
import { directoryStats, type DirectoryTab } from '../../domain/directoryFilters';
import { listingTypeFromQuery } from '../../domain/listingTypeFromQuery';
import BusinessDetailPage from '../components/BusinessDetailPage';
import ListingFormSkeleton from '../components/listingForm/ListingFormSkeleton';
import ListBusinessFab from '../components/ListBusinessFab';
import CategoryFilterChips from '../components/CategoryFilterChips';
import FeaturedProfessionalsRail from '../components/FeaturedProfessionalsRail';
import { MAX_LANYARDS } from '../components/lanyardMembers';
import DirectoryHero from '../components/directory/DirectoryHero';
import DirectorySearchBox from '../components/directory/DirectorySearchBox';
import DirectoryStatsBar from '../components/directory/DirectoryStatsBar';
import DirectoryTabs, { type DirectoryTabItem } from '../components/directory/DirectoryTabs';
import DirectoryActions, { type DirectoryViewMode } from '../components/directory/DirectoryActions';
import DirectoryResults from '../components/directory/DirectoryResults';
import DirectoryPagination from '../components/directory/DirectoryPagination';
import { fadeUpVariants } from '../components/directory/directoryMotion';

interface BusinessDirectoryPageProps {
  selectedListingId?: string | null;
  /** The tab the URL names; the "all" tab when absent. */
  initialTab?: Exclude<DirectoryTab, 'all'>;
  /** `/business-directory/new`: the create form (signed in only; signed out sees the list) */
  creating?: boolean;
}

// Lazy, like the edit form: the form body they share is then one chunk of its own,
// not part of this page that editing from My Account would have to download.
const CreateBusinessListingForm = lazy(() => import('../components/CreateBusinessListingForm'));

/** The featured professionals rail's own query: independent of the tab and filters below it. */
const PROFESSIONALS_FILTER = { listingType: 'individual' as const, limit: MAX_LANYARDS };

/** /business-directory: search, tabs, categories and the listings; a listing or the create form when the URL names one. */
const BusinessDirectoryPage: React.FC<BusinessDirectoryPageProps> = ({ selectedListingId = null, initialTab, creating = false }) => {
  const { t } = useTranslation('businessDirectory');
  const { state, dispatch } = useAppContext();
  const signedIn = !!state.currentUser;
  const results = useDirectoryResults(initialTab ?? 'all', !selectedListingId, signedIn);
  const { listings, tab, setPage } = results;
  const { listings: professionals, isLoading: professionalsLoading } = useBusinessListings(PROFESSIONALS_FILTER);
  const [viewMode, setViewMode] = useState<DirectoryViewMode>('grid');
  const [surprising, setSurprising] = useState(false);
  const [listButton, setListButton] = useState<HTMLButtonElement | null>(null);
  const listButtonOffscreen = useOffscreen(listButton);
  const [searchParams] = useSearchParams();
  const stats = useMemo(() => directoryStats(listings), [listings]);

  const voice = useVoiceSearch(heard => { results.setSearchInput(heard); results.setSearch(heard); setPage(1); });
  const openListing = useCallback((listing: BusinessListing) => navigate(paths.businessListing(generateBusinessSlug(listing))), []);
  const tabPath = (which: DirectoryTab) => paths.businessDirectory(which === 'all' ? undefined : which);

  // Listing anything needs an account.
  const requireAuth = (action: () => void) => {
    if (!state.currentUser) {
      dispatch({ type: 'TOGGLE_AUTH_MODAL', payload: { isOpen: true, view: 'login' } });
      return;
    }
    action();
  };
  const handleCreate = () => requireAuth(() => navigate(paths.businessListingNew()));
  // "Offer your services" (professionals rail): the form opens on Individual.
  const handleOfferServices = () => requireAuth(() => navigate(paths.businessListingNew('individual')));

  const handleSurprise = () => requireAuth(() => {
    if (listings.length === 0) return;
    setSurprising(true);
    setTimeout(() => {
      openListing(listings[Math.floor(Math.random() * listings.length)]);
      setSurprising(false);
    }, 800);
  });

  const handleTabChange = (next: DirectoryTab) => {
    if (next === 'mine' && !state.currentUser) {
      dispatch({ type: 'TOGGLE_AUTH_MODAL', payload: { isOpen: true, view: 'login' } });
      return;
    }
    results.setTab(next);
    setPage(1);
    navigate(tabPath(next));
  };
  const handleCategory = (category: string) => { results.setCategory(category); setPage(1); };
  const handleSearch = (e: React.FormEvent) => { e.preventDefault(); results.setSearch(results.searchInput); setPage(1); };
  const handleCreated = () => {
    // Replace, so Back does not return to an emptied form
    navigate(paths.businessDirectory('mine'), { replace: true });
    setPage(1);
    results.setSearch('');
    results.setCategory('');
  };

  // Back like the platform's own back: to wherever the visitor came from; the directory only without history.
  if (selectedListingId) return <BusinessDetailPage listingId={selectedListingId} onBack={() => goBack(tabPath(tab))} />;
  if (creating && state.currentUser) {
    return (
      <Suspense fallback={<ListingFormSkeleton />}>
        <CreateBusinessListingForm onBack={() => goBack(paths.businessDirectory())} onSuccess={handleCreated} initialType={listingTypeFromQuery(searchParams.get('type'))} />
      </Suspense>
    );
  }

  const tabs: DirectoryTabItem[] = [
    { key: 'all', label: t('tabs.all'), icon: null },
    { key: 'businesses', label: t('tabs.businesses'), icon: 'store' },
    { key: 'individuals', label: t('tabs.individuals'), icon: 'user' },
    ...(state.currentUser ? [{ key: 'mine' as const, label: t('tabs.mine', 'My Businesses'), icon: 'users' as const }] : []),
  ];

  return (
    <div className="liquid-backdrop min-h-screen">
      <DirectoryHero>
        <DirectorySearchBox value={results.searchInput} onChange={results.setSearchInput} onSubmit={handleSearch} voice={voice} onCategory={handleCategory} />
      </DirectoryHero>
      {!results.isLoading && results.total > 0 && tab !== 'mine' && <DirectoryStatsBar total={results.total} stats={stats} />}
      <AdSlot page="business-directory" placement="in-content" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8 mb-2" showPlaceholder />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        <motion.div
          className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4 mb-6"
          variants={fadeUpVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
        >
          <DirectoryTabs tabs={tabs} active={tab} onChange={handleTabChange} />
          <DirectoryActions
            viewMode={viewMode}
            onToggleView={() => setViewMode(v => (v === 'grid' ? 'map' : 'grid'))}
            canSurprise={listings.length > 1}
            surprising={surprising}
            onSurprise={handleSurprise}
            onCreate={handleCreate}
            createButtonRef={setListButton}
          />
        </motion.div>

        {/* Featured professionals: always shown, on every tab and filter (its own query), with an invitation when there are none. */}
        {professionalsLoading ? (
          <div className="mb-6 h-[26rem] animate-pulse rounded-[28px] bg-white/70 sm:mb-8" aria-hidden="true" />
        ) : (
          <FeaturedProfessionalsRail listings={professionals} onListYourself={handleOfferServices} className="mb-6 sm:mb-8" showWhenEmpty />
        )}

        <motion.div variants={fadeUpVariants} initial="hidden" whileInView="visible" viewport={{ once: true }}>
          <CategoryFilterChips selected={results.category} onSelect={handleCategory} />
        </motion.div>

        {/* Results count: a placeholder bar while loading keeps the line's height */}
        <div className="mb-4 flex min-h-5 items-center" aria-live="polite">
          {results.resultsLoading ? (
            <div className="h-3 w-32 animate-pulse rounded bg-neutral-200" />
          ) : (
            <p className="text-xs text-neutral-500 sm:text-sm">{t('results.showing', { count: tab === 'mine' ? results.myCount : results.total })}</p>
          )}
        </div>

        <DirectoryResults listings={listings} loading={results.resultsLoading} resultsKey={results.resultsKey} viewMode={viewMode} onOpen={openListing} onCreate={handleCreate} />
        {results.totalPages > 1 && tab !== 'mine' && <DirectoryPagination page={results.page} totalPages={results.totalPages} onPage={setPage} />}
      </div>

      <Footer />
      <ListBusinessFab visible={listButtonOffscreen} onClick={handleCreate} />
    </div>
  );
};

export default BusinessDirectoryPage;
