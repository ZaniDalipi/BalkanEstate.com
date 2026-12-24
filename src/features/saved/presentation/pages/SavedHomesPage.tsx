import React, { useState, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useAppContext } from '@/src/app/providers/AppContext';
import { useLoadedListings, useRealtimeProperties } from '@/src/features/properties';
import type { Property } from '@/src/shared/types/models';
import { HeartIcon } from '@/src/shared/icons';
import { ComparisonBar, ComparisonModal, useComparedIds, useCompareActions } from '@/src/features/comparison';
import Toast from '@/src/shared/components/classic/Toast';
import { FeaturedAgencies } from '@/src/features/agencies';
import Footer from '@/src/shared/components/layout/Footer';
import { generatePropertySlug } from '@/src/shared/utils/slug';
import SavedItemsHeroBanner from '@/src/features/saved/presentation/components/SavedItemsHeroBanner';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { groupHomesByPlace } from '../../domain/groupHomes';
import { useSavedHomes } from '../hooks/useSavedHomes';
import { useSavedPeople } from '../hooks/useSavedPeople';
import SavedPropertiesTab from '../components/homes/SavedPropertiesTab';
import SavedAgentsTab from '../components/homes/SavedAgentsTab';
import SavedAgenciesTab from '../components/homes/SavedAgenciesTab';
import { dialogActions } from '@/src/app/store/dialogsStore';

type Tab = 'properties' | 'agents' | 'agencies';

/** /saved-homes: the saved homes, agents and agencies, with the comparison bar. */
const SavedPropertiesPage: React.FC = () => {
  const { t } = useTranslation(['property', 'nav', 'agents']);
  const { state } = useAppContext();
  const { isAuthenticated, isLoadingUserData } = state;
  const properties = useLoadedListings();
  const comparisonList = useComparedIds();
  const compare = useCompareActions();
  const savedHomes = useSavedHomes();
  const people = useSavedPeople(isAuthenticated);
  const [isComparisonModalOpen, setComparisonModalOpen] = useState(false);
  const [toast, setToast] = useState<{ show: boolean, message: string, type: 'success' | 'error' }>({ show: false, message: '', type: 'success' });
  const [activeTab, setActiveTab] = useState<Tab>('properties');

  // Live listing updates over the socket while the page is open.
  useRealtimeProperties({});

  const showToast = (message: string, type: 'success' | 'error') => setToast({ show: true, message, type });
  const groupedHomes = useMemo(() => groupHomesByPlace(savedHomes), [savedHomes]);
  const selectedForComparison = useMemo(
    () => comparisonList.map(id => properties.find(p => p.id === id)).filter((p): p is Property => p !== undefined),
    [comparisonList, properties],
  );
  const exampleProperties = useMemo(() => properties.slice(0, 4), [properties]);
  const removeFromComparison = compare.remove;

  const handleViewComparedProperty = (property: Property) => {
    setComparisonModalOpen(false);
    navigate(paths.property(generatePropertySlug(property)), { state: { property }, direction: 'up' });
  };

  const renderContent = () => {
    if (!isAuthenticated) {
      return (
        <div className="text-center py-16 px-4 bg-white rounded-2xl shadow-lg">
          <HeartIcon className="w-12 h-12 text-neutral-300 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-neutral-800">{t('property:saved.loginToView')}</h3>
          <p className="text-neutral-500 mt-2">{t('property:saved.saveDescription')}</p>
          <button
            onClick={() => dialogActions.openAuth()}
            className="mt-6 px-6 py-3 bg-primary text-white font-bold rounded-lg shadow-md hover:bg-primary-dark transition-colors"
          >
            {t('nav:loginRegister')}
          </button>
        </div>
      );
    }
    if (activeTab === 'agents') return <SavedAgentsTab agents={people.agents} isLoading={people.isLoadingAgents} />;
    if (activeTab === 'agencies') return <SavedAgenciesTab agencies={people.agencies} isLoading={people.isLoadingAgencies} />;
    return (
      <SavedPropertiesTab
        groupedHomes={groupedHomes}
        isLoading={isLoadingUserData}
        exampleProperties={exampleProperties}
        showToast={showToast}
      />
    );
  };

  return (
    <div className="bg-neutral-50 flex flex-col">
      <Toast show={toast.show} message={toast.message} type={toast.type} onClose={() => setToast({ ...toast, show: false })} />
      <ComparisonModal
        isOpen={isComparisonModalOpen}
        onClose={() => setComparisonModalOpen(false)}
        properties={selectedForComparison}
        onRemove={removeFromComparison}
        onViewProperty={handleViewComparedProperty}
      />

      {/* Hero banner with the tabs */}
      <SavedItemsHeroBanner
        savedPropertiesCount={savedHomes.length}
        savedAgentsCount={people.agents.length}
        savedAgenciesCount={people.agencies.length}
        activeTab={activeTab}
        onTabChange={setActiveTab}
      />

      <main className={`flex-grow ${comparisonList.length > 0 ? 'pb-20' : 'pb-8'}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {renderContent()}
        </div>
      </main>
      {comparisonList.length > 0 && (
        <ComparisonBar
          properties={selectedForComparison}
          onCompareNow={() => setComparisonModalOpen(true)}
          onRemove={removeFromComparison}
          onClear={compare.clear}
        />
      )}

      <div className="bg-neutral-50 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h3 className="text-xl font-bold text-neutral-800 mb-4">{t('property:saved.featuredAgencies')}</h3>
          <FeaturedAgencies />
        </div>
      </div>

      <Footer />
    </div>
  );
};

export default SavedPropertiesPage;
