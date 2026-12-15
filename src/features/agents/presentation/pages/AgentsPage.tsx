import React from 'react';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router-dom';
import { useAppContext } from '@/context/AppContext';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { AdSlot } from '@/src/features/promo';
import { getPublicAgency } from '@/src/features/agencies';
import Footer from '@/components/shared/Footer';
import AgentsHeroBanner from '@/components/shared/AgentsHeroBanner';
import { SEO } from '@/src/components/seo';
import { activeFilterCount, totalActiveListings } from '../../domain/agentDirectory';
import { useAgentDirectory } from '../hooks/directory/useAgentDirectory';
import { useDirectoryView } from '../hooks/directory/useDirectoryView';
import { useAgentRequestForm } from '../hooks/directory/useAgentRequestForm';
import AgentsPageBackdrop from '../components/directory/AgentsPageBackdrop';
import DirectoryToolbar from '../components/directory/DirectoryToolbar';
import DirectoryFiltersPanel from '../components/directory/DirectoryFiltersPanel';
import DirectoryResults from '../components/directory/DirectoryResults';
import DirectoryAgencies from '../components/directory/DirectoryAgencies';
import AgentRequestSection from '../components/directory/AgentRequestSection';
import AgentsFaq from '../components/directory/AgentsFaq';
import AgentsJoinCta from '../components/directory/AgentsJoinCta';
import AgentProfilePage from './AgentProfilePage';

/** Opens an agency's page (nothing happens if it cannot be loaded). */
const openAgency = async (agencyId: string) => {
  try {
    const agency = await getPublicAgency(agencyId);
    if (agency) navigate(paths.agencyOf(agency), { state: { agency } });
  } catch {
    // The user stays on the directory.
  }
};

/** The agents directory, or the profile of the agent the URL names (/agents/:agentId). */
const AgentsPage: React.FC = () => {
  const { t } = useTranslation(['agents', 'common']);
  const { state } = useAppContext();
  const selectedAgentId = useParams().agentId ?? null;
  const directory = useAgentDirectory(selectedAgentId);
  const agents = directory.agents;
  const view = useDirectoryView(agents);
  const request = useAgentRequestForm();

  if (directory.selectedAgent) {
    const selected = directory.selectedAgent;
    return <AgentProfilePage key={selected.agentId || selected.id} agent={selected} />;
  }

  if (directory.fetchingAgent) {
    return (
      <div className="min-h-screen bg-neutral-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-500">{t('common:loading')}</p>
        </div>
      </div>
    );
  }

  const myAgentId = state.currentUser?.role === 'agent' ? state.currentUser.agentId : undefined;

  return (
    <div className="bg-neutral-50 flex flex-col relative">
      <SEO
        title={t('agents:page.title')}
        description={t('agents:page.description', { count: agents.length })}
        canonical={`${typeof window !== 'undefined' ? window.location.origin : ''}/agents`}
        type="website"
      />
      <AgentsPageBackdrop />
      <AgentsHeroBanner
        searchQuery={view.searchQuery}
        onSearchChange={view.setSearchQuery}
        searchTab={view.searchTab}
        onSearchTabChange={view.setSearchTab}
        totalAgents={agents.length}
        totalAgencies={directory.agencies.length}
        totalProperties={totalActiveListings(agents)}
      />

      <main className="w-full flex-grow">
        <div className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
          <AdSlot page="agents" placement="in-content" className="mb-6" showPlaceholder />

          <div className="mb-6">
            <div className="bg-white rounded-xl shadow-md border border-gray-200 p-4 sm:p-6">
              <DirectoryToolbar
                sortBy={view.sortBy}
                onSortChange={view.setSortBy}
                myAgentId={myAgentId}
                showFilters={view.showFilters}
                onToggleFilters={() => view.setShowFilters(!view.showFilters)}
                filterCount={activeFilterCount(view.filters)}
              />
              {view.showFilters && <DirectoryFiltersPanel filters={view.filters} onChange={view.setFilters} />}
            </div>
          </div>

          <DirectoryResults
            loading={directory.loading}
            totalAgents={agents.length}
            filteredAgents={view.filteredAgents}
            searchQuery={view.searchQuery}
            onClearSearch={() => view.setSearchQuery('')}
            visibleCount={view.visibleCount}
            onShowMore={view.showMore}
          />
          <DirectoryAgencies agencies={directory.agencies} onOpenAgency={openAgency} />
          <AgentRequestSection
            form={request.form}
            onChange={request.update}
            isSubmitting={request.isSubmitting}
            sent={request.sent}
            onSubmit={request.submit}
          />
          <AgentsFaq />
          <AgentsJoinCta />
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default AgentsPage;
