import React, { useState, useMemo, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useAppContext } from '@/src/app/providers/AppContext';
import Footer from '@/src/shared/components/layout/Footer';
import { FeaturedAgencies } from '@/src/features/agencies';
import SavedSearchesHeroBanner from '@/src/features/saved/presentation/components/SavedSearchesHeroBanner';
import { SEO } from '@/src/shared/components/seo';
import { exampleSearch } from '../../domain/exampleSearch';
import { canUseSearchAlerts } from '../../domain/searchAlerts';
import { sortedSearches as sortSearches, type SearchSort } from '../../domain/savedSearches';
import { useNotification } from '@/src/shared/hooks/useNotification';
import { useAddSavedSearch, useSavedSearches } from '../hooks/useSavedSearches';
import { useSavedSearchCounts } from '../hooks/useSavedSearchResults';
import { useSavedSearchesBulk } from '../hooks/useSavedSearchesBulk';
import SavedSearchAccordion from '../components/SavedSearchAccordion';
import GlassPanel from '../components/searches/GlassPanel';
import NoSavedSearches from '../components/searches/NoSavedSearches';
import { dialogActions } from '@/src/app/store/dialogsStore';

/** /saved-searches: the saved searches with sorting, alerts for all, and delete all. */
const SavedSearchesPage: React.FC = () => {
  const { t } = useTranslation(['saved']);
  const { state } = useAppContext();
  const { isAuthenticated, currentUser } = state;
  const savedSearches = useSavedSearches();
  const addSavedSearch = useAddSavedSearch();
  const { error: showError } = useNotification();
  const savedIds = useMemo(() => savedSearches.map((search) => search.id), [savedSearches]);
  const { counts, isLoading: isCounting } = useSavedSearchCounts(savedIds);
  const [isSavingExample, setIsSavingExample] = useState(false);
  const [sortBy, setSortBy] = useState<SearchSort>('createdAt');
  const isPro = useMemo(() => canUseSearchAlerts(currentUser), [currentUser]);
  const bulk = useSavedSearchesBulk(savedSearches, isPro);
  const sortedSearches = useMemo(() => sortSearches(savedSearches, sortBy), [savedSearches, sortBy]);

  // Scroll to top on mount and when the sort changes.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [sortBy]);

  const renderContent = () => {
    if (!isAuthenticated) {
      return (
        <GlassPanel title={t('loginRequired.title')} text={t('loginRequired.description')}>
          <button
            onClick={() => dialogActions.openAuth()}
            className="mt-6 px-6 py-3 bg-primary text-white font-medium rounded-xl shadow-md hover:bg-primary-dark transition-colors"
          >
            {t('loginRequired.button')}
          </button>
        </GlassPanel>
      );
    }
    if (sortedSearches.length === 0) {
      const saveExample = async () => {
        setIsSavingExample(true);
        try {
          await addSavedSearch(exampleSearch(t('example.name'), Date.now()));
        } catch {
          await showError(t('common:error', 'Error'), t('example.saveFailed', "We couldn't save the example. Please try again."));
        } finally {
          setIsSavingExample(false);
        }
      };
      return <NoSavedSearches onSaveExample={() => void saveExample()} isSaving={isSavingExample} />;
    }
    return (
      <div className="space-y-4">
        {sortedSearches.map(search => (
          <SavedSearchAccordion key={search.id} search={search} counts={counts?.get(search.id)} isCounting={isCounting} />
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
