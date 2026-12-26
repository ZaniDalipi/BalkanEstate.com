import React from 'react';
import { useTranslation } from 'react-i18next';
import AgentsHeroBanner from '@/components/shared/AgentsHeroBanner';
import Footer from '@/components/shared/Footer';
import { useAgencies } from '@/src/features/agencies/hooks/useAgencies';
import { AdSlot } from '@/src/features/promo';
import { SEO } from '@/src/components/seo';
import { useSearchBox } from '@/src/shared/hooks/useSearchBox';
import { NO_AGENT_FILTERS, activeAgentFilters, type AgentQuickSearch } from '../../domain/agentSearch';
import { useAgentDirectory, useAgentTotals } from '../../hooks/useAgentDirectory';
import { useAgentSearch } from '../../hooks/useAgentSearch';
import { hasPlace, placeName, withoutPlace } from '../../domain/agentPlace';
import AgentScoringPanel from '../AgentScoringPanel';
import AgentContactForm from './AgentContactForm';
import AgentFilterBar from './AgentFilterBar';
import AgentResults from './AgentResults';
import AgentsCta from './AgentsCta';
import AgentsFaq from './AgentsFaq';
import AgentsNearHeader from './AgentsNearHeader';
import DirectoryAgencies from './DirectoryAgencies';

/** Every agent: searched and filtered through the link, answered by the database. */
const AgentsDirectory: React.FC = () => {
  const { t } = useTranslation('agents');
  const { search, update } = useAgentSearch();
  const found = useAgentDirectory(search);
  const totals = useAgentTotals();
  const { agencies, total: agencyTotal, isLoading: agenciesLoading } = useAgencies({ limit: 12 });
  const box = useSearchBox(search.q, (text, history) => update({ q: text || null }, history));
  const nearPlace = hasPlace(search);

  const clear = () => {
    box.drop();
    update({ ...NO_AGENT_FILTERS, ...withoutPlace(search), q: null });
  };
  const quickSearch = ({ label, change }: AgentQuickSearch) =>
    change ? update(change) : box.submit(t(`search.quickSearch.${label}`));
  const searching = Boolean(search.q) || activeAgentFilters(search) > 0 || nearPlace || Boolean(search.inCountry || search.inCity);

  return (
    <div className="bg-neutral-50 flex flex-col relative">
      <SEO
        title={t('page.title')}
        description={t('page.description', { count: totals?.agents ?? found.total })}
        canonical={`${window.location.origin}/agents`}
        // Filtered views are internal search results; only the plain page is indexed.
        noindex={window.location.search.length > 1}
        type="website"
      />
      {nearPlace ? (
        <AgentsNearHeader
          place={placeName(search)}
          total={found.isLoading || found.isError ? undefined : found.total}
          radiusKm={found.radiusKm}
          failed={found.isError}
          onShowAll={() => update(withoutPlace(search))}
        />
      ) : (
        <AgentsHeroBanner
          searchQuery={box.text}
          onSearchChange={box.type}
          onSearch={() => box.submit()}
          onClearSearch={() => box.submit('')}
          onQuickSearch={quickSearch}
          searchTab={search.in}
          onSearchTabChange={(tab) => {
            box.drop();
            update({ in: tab, q: null });
          }}
          totalAgents={totals?.agents}
          totalAgencies={agenciesLoading ? undefined : agencyTotal}
          totalProperties={totals?.activeListings}
        />
      )}

      <main className="w-full flex-grow">
        <div className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
          {/* Ad — horizontal leaderboard above the agent filters/list */}
          <AdSlot page="agents" placement="in-content" className="mb-6" showPlaceholder />
          <AgentFilterBar search={search} update={update} />

          {(!nearPlace || search.q) && (
            <div className="mb-8">
              <h2 className="text-2xl sm:text-3xl font-bold text-neutral-900 mb-2">{t('results.title')}</h2>
              <p className="min-h-6 text-neutral-600 text-sm sm:text-base" aria-live="polite">
                {search.q && !found.isLoading && (
                  <>
                    {t(found.total === 1 ? 'results.showingMatching' : 'results.showingMatchingPlural', { count: found.total, query: search.q })}
                    <button type="button" onClick={() => box.submit('')} className="ml-2 min-h-11 text-primary hover:underline font-semibold">
                      {t('search.clearSearch')}
                    </button>
                  </>
                )}
                {!search.q && totals && t('results.description', { count: totals.agents })}
              </p>
            </div>
          )}

          <AgentScoringPanel className="mb-8" />
          <AgentResults found={found} onClear={searching ? clear : undefined} nearPlace={nearPlace} />
          <DirectoryAgencies agencies={agencies} />
          <AgentContactForm />
          <AgentsFaq />
          <AgentsCta />
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default AgentsDirectory;
