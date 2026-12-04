import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAppContext } from '@/context/AppContext';
import Footer from '@/components/shared/Footer';
import { SEO } from '@/src/components/seo';
import { directoryTotals, type DirectoryFilter, type DirectorySort } from '../../domain/agencyDirectory';
import AgenciesBackdrop from '../components/list/AgenciesBackdrop';
import AgenciesHeroBanner from '../components/list/AgenciesHeroBanner';
import AgenciesListStyles from '../components/list/AgenciesListStyles';
import AgencyDirectoryGrid from '../components/list/AgencyDirectoryGrid';
import AgencyDirectoryHeader from '../components/list/AgencyDirectoryHeader';
import { AgencyDirectoryEmpty, AgencyDirectoryError, AgencyDirectoryLoading } from '../components/list/AgencyDirectoryStates';
import AgencyDirectoryToolbar from '../components/list/AgencyDirectoryToolbar';
import CreateAgencyCta from '../components/list/CreateAgencyCta';
import { useAgencyDirectory } from '../hooks/list/useAgencyDirectory';
import { useCreateAgencyGate } from '../hooks/list/useCreateAgencyGate';

const POPULAR_SEARCHES = ['belgrade', 'zagreb', 'luxury', 'tirana', 'commercial', 'residential'] as const;

/** The agencies directory: search, filters and order, the ranked agencies, and creating one. */
const AgenciesListPage: React.FC = () => {
  const { t } = useTranslation(['agents']);
  const { state } = useAppContext();
  const [filter, setFilter] = useState<DirectoryFilter>('all');
  const [sortBy, setSortBy] = useState<DirectorySort>('properties');
  // Searches name, city, country, description and specialties.
  const [searchQuery, setSearchQuery] = useState('');

  const currentUser = state.currentUser;
  const hasAgency = currentUser?.role === 'agent' && !!currentUser?.agencyId;
  const { agencies, loading, error, refetch } = useAgencyDirectory({ filter, search: searchQuery, sortBy, myAgencyId: currentUser?.agencyId });
  const createAgency = useCreateAgencyGate(() => setFilter('myAgency'));
  const totals = directoryTotals(agencies);

  let content: React.ReactNode;
  if (error) content = <AgencyDirectoryError error={error} onRetry={refetch} />;
  else if (loading) content = <AgencyDirectoryLoading />;
  else if (agencies.length === 0) content = <AgencyDirectoryEmpty filter={filter} searchQuery={searchQuery} onCreate={createAgency} />;
  else content = <AgencyDirectoryGrid agencies={agencies} />;

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 via-white to-gray-50 relative overflow-x-hidden">
      <AgenciesBackdrop />
      <SEO
        title={t('agencies.pageTitle')}
        description={t('agencies.pageDescription', { count: agencies.length })}
        canonical={`${typeof window !== 'undefined' ? window.location.origin : ''}/agencies`}
        type="website"
      />
      <AgenciesListStyles />

      <AgenciesHeroBanner
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onSearch={refetch}
        totalAgencies={agencies.length}
        totalAgents={totals.totalAgents}
        totalProperties={totals.totalProperties}
        popularSearches={POPULAR_SEARCHES.map(key => t(`agencies.popularSearch.${key}`))}
      />

      <main className="w-full flex-grow">
        <div className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
          <AgencyDirectoryToolbar filter={filter} onFilter={setFilter} sortBy={sortBy} onSort={setSortBy} showMyAgency={hasAgency} />
          <div className="mb-8 sm:mb-12">
            <AgencyDirectoryHeader agencies={agencies} filter={filter} searchQuery={searchQuery} />
            {content}
          </div>
          <CreateAgencyCta onCreate={createAgency} />
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default AgenciesListPage;
