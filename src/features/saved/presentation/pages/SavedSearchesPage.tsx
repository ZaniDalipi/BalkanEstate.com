import React, { useState, useMemo, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useAppContext } from '@/context/AppContext';
import Footer from '@/components/shared/Footer';
import FeaturedAgencies from '@/components/FeaturedAgencies';
import SavedSearchesHeroBanner from '@/src/features/saved/presentation/components/SavedSearchesHeroBanner';
import { SEO } from '@/src/components/seo';
import { exampleSearch } from '../../domain/exampleSearch';
import { canUseSearchAlerts } from '../../domain/searchAlerts';
import { sortedSearches as sortSearches, type SearchSort } from '../../domain/savedSearches';
import { useSavedSearches, useSavedSearchesCache } from '../hooks/useSavedSearches';
import { useSavedSearchesBulk } from '../hooks/useSavedSearchesBulk';
import SavedSearchAccordion from '../components/SavedSearchAccordion';
import GlassPanel from '../components/searches/GlassPanel';
import NoSavedSearches from '../components/searches/NoSavedSearches';

/** /saved-searches: the saved searches with sorting, alerts for all, and delete all. */
const SavedSearchesPage: React.FC = () => {
  const { t } = useTranslation(['saved']);
  const { state, dispatch, fetchProperties } = useAppContext();
  const { isAuthenticated, currentUser } = state;
  const savedSearches = useSavedSearches();
  const searchesCache = useSavedSearchesCache();
  const [sortBy, setSortBy] = useState<SearchSort>('createdAt');
  const isPro = useMemo(() => canUseSearchAlerts(currentUser), [currentUser]);
  const bulk = useSavedSearchesBulk(savedSearches, isPro);
  const sortedSearches = useMemo(() => sortSearches(savedSearches, sortBy), [savedSearches, sortBy]);

  // Always fetch ALL properties (sale and rent): the buy page loads only sale
  // properties, so saved rental searches would otherwise find no matches.
  useEffect(() => {
    fetchProperties();
  }, [fetchProperties]);

  // Scroll to top on mount and when the sort changes.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [sortBy]);

  const renderContent = () => {
    if (!isAuthenticated) {
      return (
        <GlassPanel title={t('loginRequired.title')} text={t('loginRequired.description')}>
          <button
            onClick={() => dispatch({ type: 'TOGGLE_AUTH_MODAL', payload: { isOpen: true } })}
            className="mt-6 px-6 py-3 bg-primary text-white font-medium rounded-xl shadow-md hover:bg-primary-dark transition-colors"
          >
            {t('loginRequired.button')}
          </button>
        </GlassPanel>
      );
    }
    if (sortedSearches.length === 0) {
      return <NoSavedSearches onSaveExample={() => searchesCache.add(exampleSearch(t('example.name'), Date.now()))} />;
    }
    return (
      <div className="space-y-4">
        {sortedSearches.map(search => (
          // The accordion records the visit itself when it opens.
          <SavedSearchAccordion key={search.id} search={search} onOpen={() => {}} />
        ))}
      </div>
    );
  };

  return (
    <div className="bg-neutral-50 flex flex-col">
      {/* Private page: not indexed */}
      <SEO title={t('page.title')} description={t('page.description')} noindex={true} />

      <SavedSearchesHeroBanner
        totalSearches={sortedSearches.length}
        sortBy={sortBy}
        onSortChange={setSortBy}
        onClearAll={bulk.clearAll}
        isClearing={bulk.isClearing}
        emailAlertsEnabled={bulk.emailAlertsEnabled}
        onToggleEmailAlerts={bulk.toggleEmailAlerts}
        isPro={isPro}
        isTogglingAlerts={bulk.isTogglingAlerts}
      />

      <main className="py-8 flex-grow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {renderContent()}
        </div>
      </main>

      <div className="mt-12">
        <FeaturedAgencies />
      </div>

      <Footer />
    </div>
  );
};

export default SavedSearchesPage;
