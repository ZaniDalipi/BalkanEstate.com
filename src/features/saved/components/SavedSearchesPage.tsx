import React, { useState, useMemo, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useAppContext } from '@/context/AppContext';
import SavedSearchAccordion from './SavedSearchAccordion';
import { MagnifyingGlassPlusIcon, TrashIcon } from '@/constants';
import { initialFilters, type SavedSearch } from '@/types';
import AdvertisementBanner from '@/src/features/seller/components/AdvertisementBanner';
import Footer from '@/components/shared/Footer';
import FeaturedAgencies from '@/components/FeaturedAgencies';
import { SEO } from '@/src/components/seo';
import * as api from '../api';
import { useConfirmation } from '@/src/shared/hooks/useConfirmation';
import { useNotification } from '@/src/shared/hooks/useNotification';
// Decorative3D imports removed - using liquid glass style instead
import SavedSearchesHeroBanner from '@/components/shared/SavedSearchesHeroBanner';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { useSavedSearchCounts } from '../hooks/useSavedSearchResults';
import { useLinkedSavedSearch } from '../hooks/useLinkedSavedSearch';
import { useSignInOnArrival } from '../hooks/useSignInOnArrival';
import LinkedSearchMissing from './LinkedSearchMissing';
import SavedSearchesSkeleton from './SavedSearchesSkeleton';

// Helper to validate a saved search has basic required fields
// Note: drawnBoundsJSON validation happens in SavedSearchAccordion - corrupted bounds just won't show map area
const isValidSavedSearch = (search: SavedSearch): boolean => {
    return !!(search && search.id && search.name);
};



const SavedSearchesPage: React.FC = () => {
  const { t } = useTranslation(['saved']);
  const { state, dispatch, addSavedSearch } = useAppContext();
  const { savedSearches, isAuthenticated, currentUser, isLoadingUserData } = state;
  useSignInOnArrival();
  const { linkedId, status: linkedStatus } = useLinkedSavedSearch(savedSearches, isLoadingUserData);
  const savedIds = useMemo(() => savedSearches.map((search) => search.id), [savedSearches]);
  const { counts, isLoading: isCounting } = useSavedSearchCounts(savedIds);
  const [isSavingExample, setIsSavingExample] = useState(false);
  const [sortBy, setSortBy] = useState<'createdAt' | 'name' | 'lastAccessed'>('createdAt');
  const [isClearing, setIsClearing] = useState(false);
  const [isTogglingAlerts, setIsTogglingAlerts] = useState(false);
  const { confirm } = useConfirmation();
  const { success, error: showError } = useNotification();

  // Check if user has Pro subscription (buyer tier or higher)
  const isPro = useMemo(() => {
    if (!currentUser) return false;
    // Check unified subscription object
    if (currentUser.subscription) {
      const { tier, status } = currentUser.subscription;
      const eligibleTiers = ['buyer', 'pro', 'agency_owner', 'agency_agent'];
      // Include 'canceled' and 'pending_cancellation' - backend already ensures subscription hasn't expired
      const eligibleStatuses = ['active', 'trial', 'grace', 'canceled', 'pending_cancellation'];
      if (eligibleTiers.includes(tier) && eligibleStatuses.includes(status)) return true;
    }
    // Fallback: check legacy subscription fields
    if (currentUser.isSubscribed && currentUser.subscriptionPlan &&
        (!currentUser.subscriptionStatus || ['active', 'trial', 'grace'].includes(currentUser.subscriptionStatus))) {
      return true;
    }
    return false;
  }, [currentUser]);

  // Check if any saved search has alerts enabled
  const emailAlertsEnabled = useMemo(() => {
    return savedSearches.some(search => search.alertsEnabled);
  }, [savedSearches]);

  // Handle global toggle of email alerts
  const handleToggleEmailAlerts = async () => {
    // If not Pro, navigate to pricing page
    if (!isPro) {
      navigate(paths.pricing());
      return;
    }

    // If no saved searches exist, inform the user
    if (savedSearches.length === 0) {
      await showError(
        t('alerts.noSearchesTitle', 'No Saved Searches'),
        t('alerts.noSearchesMessage', 'Save a property search first, then enable email alerts to get notified about new matches')
      );
      return;
    }

    // Toggle all saved searches alerts
    const newAlertsState = !emailAlertsEnabled;
    setIsTogglingAlerts(true);

    try {
      // Update all saved searches
      await Promise.all(
        savedSearches.map(search =>
          api.updateSavedSearchAlerts(search.id, newAlertsState, search.alertFrequency || 'instant')
        )
      );

      // Update local state for all saved searches
      savedSearches.forEach(search => {
        dispatch({
          type: 'UPDATE_SAVED_SEARCH',
          payload: { ...search, alertsEnabled: newAlertsState }
        });
      });

      if (newAlertsState) {
        await success(
          t('alerts.enabledTitle', 'Alerts Enabled'),
          t('alerts.enabledMessage', 'You will receive email notifications for all saved searches')
        );
      } else {
        await success(
          t('alerts.disabledTitle', 'Alerts Disabled'),
          t('alerts.disabledMessage', 'Email notifications have been turned off')
        );
      }
    } catch (err) {
      // Error removed
      await showError(
        t('common:error', 'Error'),
        t('alerts.toggleFailed', 'Failed to update alert settings')
      );
    } finally {
      setIsTogglingAlerts(false);
    }
  };

  // Scroll to top on mount and when sort changes
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [sortBy]);

  const handleClearAll = async () => {
    const confirmed = await confirm({
      title: t('clearAll.confirmTitle', 'Delete All Saved Searches'),
      message: t('clearAll.confirmMessage', 'Are you sure you want to delete all saved searches? This cannot be undone.'),
      confirmLabel: t('clearAll.confirmButton', 'Delete All'),
      cancelLabel: t('clearAll.cancelButton', 'Cancel'),
      type: 'danger',
    });

    if (!confirmed) {
      return;
    }
    setIsClearing(true);
    try {
      await api.deleteAllSavedSearches();
      dispatch({ type: 'CLEAR_ALL_SAVED_SEARCHES' });
    } catch (error) {
      // Error removed
      dispatch({
        type: 'SHOW_ALERT',
        payload: {
          type: 'error',
          title: t('common:error', 'Error'),
          message: t('saved:searches.clearFailed', 'Failed to clear saved searches'),
        },
      });
    } finally {
      setIsClearing(false);
    }
  };

  const sortedSearches = useMemo(() => {
    // Filter out invalid/corrupted entries before sorting
    const valid = savedSearches.filter(isValidSavedSearch);
    valid.sort((a, b) => {
      switch (sortBy) {
        case 'name':
          return (a.name || '').localeCompare(b.name || '');
        case 'lastAccessed':
          return (b.lastAccessed || 0) - (a.lastAccessed || 0);
        case 'createdAt':
        default:
          return (b.createdAt || 0) - (a.createdAt || 0);
      }
    });
    return valid;
  }, [savedSearches, sortBy]);


  const renderContent = () => {
    if (!isAuthenticated) {
        return (
            <div
              className="text-center py-16 px-4 rounded-2xl border border-white/50 relative overflow-hidden"
              style={{
                background: 'rgba(255, 255, 255, 0.55)',
                backdropFilter: 'blur(24px)',
                WebkitBackdropFilter: 'blur(24px)',
                boxShadow: '0 8px 32px rgba(0,0,0,0.08), inset 0 1px 2px rgba(255,255,255,0.8)',
              }}
            >
                <div className="relative z-10">
                  <div
                    className="w-16 h-16 mx-auto mb-4 rounded-2xl flex items-center justify-center border border-white/60"
                    style={{ background: 'rgba(255,255,255,0.6)', boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }}
                  >
                    <MagnifyingGlassPlusIcon className="w-8 h-8 text-primary" />
                  </div>
                  <h3 className="text-xl font-semibold text-neutral-800">{t('loginRequired.title')}</h3>
                  <p className="text-neutral-500 mt-2">{t('loginRequired.description')}</p>
                  <button
                      onClick={() => dispatch({ type: 'TOGGLE_AUTH_MODAL', payload: { isOpen: true } })}
                      className="mt-6 px-6 py-3 bg-primary text-white font-medium rounded-xl shadow-md hover:bg-primary-dark transition-colors"
                  >
                      {t('loginRequired.button')}
                  </button>
                </div>
            </div>
        );
    }

    if (isLoadingUserData && sortedSearches.length === 0) return <SavedSearchesSkeleton />;

    if (sortedSearches.length === 0) {
        const handleSaveExample = async () => {
            const now = Date.now();
            const exampleSearch: SavedSearch = {
                id: 'ss-example',
                name: t('example.name'),
                filters: { ...initialFilters, query: 'Belgrade', maxPrice: 400000 },
                drawnBoundsJSON: null,
                createdAt: now,
                lastAccessed: now,
                seenPropertyIds: [],
            };
            setIsSavingExample(true);
            try {
                await addSavedSearch(exampleSearch);
            } catch {
                await showError(t('common:error', 'Error'), t('example.saveFailed', "We couldn't save the example. Please try again."));
            } finally {
                setIsSavingExample(false);
            }
        };

        return (
             <div
               className="text-center py-16 px-4 rounded-2xl border border-white/50 relative overflow-hidden"
               style={{
                 background: 'rgba(255, 255, 255, 0.55)',
                 backdropFilter: 'blur(24px)',
                 WebkitBackdropFilter: 'blur(24px)',
                 boxShadow: '0 8px 32px rgba(0,0,0,0.08), inset 0 1px 2px rgba(255,255,255,0.8)',
               }}
             >
                <div className="relative z-10">
                  <div
                    className="w-16 h-16 mx-auto mb-4 rounded-2xl flex items-center justify-center border border-white/60"
                    style={{ background: 'rgba(255,255,255,0.6)', boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }}
                  >
                    <MagnifyingGlassPlusIcon className="w-8 h-8 text-primary" />
                  </div>
                  <h3 className="text-xl font-semibold text-neutral-800">{t('empty.title')}</h3>
                  <p className="text-neutral-500 mt-2">{t('empty.description')}</p>

                  <div
                    className="mt-6 p-4 rounded-xl border border-white/50 max-w-md mx-auto flex items-center justify-between"
                    style={{ background: 'rgba(255,255,255,0.5)', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}
                  >
                      <p className="font-semibold text-neutral-700">{t('example.label')}: {t('example.name')}</p>
                      <button
                          onClick={handleSaveExample}
                          disabled={isSavingExample}
                          className="px-4 py-2 bg-secondary text-white font-medium rounded-xl shadow-sm hover:bg-opacity-90 transition-colors text-sm"
                      >
                          + {t('example.save')}
                      </button>
                  </div>

                  <button
                      onClick={() => navigate(paths.search())}
                      className="mt-8 px-6 py-3 bg-primary text-white font-medium rounded-xl shadow-md hover:bg-primary-dark transition-colors"
                  >
                      {t('empty.startSearch')}
                  </button>
                </div>
            </div>
        );
    }
    
    return (
        <div className="space-y-4">
          {sortedSearches.map((search) => (
            <SavedSearchAccordion
                key={search.id}
                search={search}
                counts={counts?.get(search.id)}
                isCounting={isCounting}
                isLinked={search.id === linkedId}
            />
          ))}
        </div>
    );
  };

  return (
    <div className="bg-neutral-50 flex flex-col">
      {/* SEO - noindex for private page */}
      <SEO
        title={t('page.title')}
        description={t('page.description')}
        noindex={true}
      />

      {/* Modern Hero Banner */}
      <SavedSearchesHeroBanner
        totalSearches={sortedSearches.length}
        sortBy={sortBy}
        onSortChange={setSortBy}
        onClearAll={handleClearAll}
        isClearing={isClearing}
        emailAlertsEnabled={emailAlertsEnabled}
        onToggleEmailAlerts={handleToggleEmailAlerts}
        isPro={isPro}
        isTogglingAlerts={isTogglingAlerts}
      />

      <main className="py-8 flex-grow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            {isAuthenticated && linkedStatus === 'missing' && <LinkedSearchMissing />}
            {renderContent()}
        </div>
      </main>

      {/* Featured Agencies Banner - Add this section */}
      <div className="mt-12">
        <FeaturedAgencies />
      </div>

      {/* Footer */}
      <Footer />
    </div>
  );
};

export default SavedSearchesPage;