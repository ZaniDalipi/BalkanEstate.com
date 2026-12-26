import React from 'react';
import { useTranslation } from 'react-i18next';
import AgenciesHeroBanner from '@/components/shared/AgenciesHeroBanner';
import Footer from '@/components/shared/Footer';
import { useAppContext } from '@/context/AppContext';
import { SEO } from '@/src/components/seo';
import { useSearchBox } from '@/src/shared/hooks/useSearchBox';
import { ALL_AGENCIES, isNarrowed } from '../domain/agencySearch';
import { useAgencyDirectory } from '../hooks/useAgencyDirectory';
import { useAgencySearch } from '../hooks/useAgencySearch';
import { useCreateAgency } from '../hooks/useCreateAgency';
import AgencyFilterBar from './directory/AgencyFilterBar';
import AgencyResults from './directory/AgencyResults';
import AgencyStatsRow from './directory/AgencyStatsRow';
import CreateAgencyCta from './directory/CreateAgencyCta';

const POPULAR = ['belgrade', 'zagreb', 'luxury', 'tirana', 'commercial', 'residential'];

/** Every agency: searched, filtered and ordered through the link, answered by the database. */
const AgenciesListPage: React.FC = () => {
  const { t } = useTranslation('agents');
  const { currentUser } = useAppContext().state;
  const ownAgencyId = currentUser?.role === 'agent' ? currentUser.agencyId || undefined : undefined;
  const { search, update } = useAgencySearch();
  const found = useAgencyDirectory(search, ownAgencyId);
  const createAgency = useCreateAgency(() => update({ show: 'mine' }));
  const box = useSearchBox(search.q, (text, history) => update({ q: text || null }, history));
  // A link to "my agency" opened by someone without one lists them all.
  const mine = search.show === 'mine' && Boolean(ownAgencyId);
  const clear = () => {
    box.drop();
    update(ALL_AGENCIES);
  };
  const featured = search.show === 'featured';

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 via-white to-gray-50 relative overflow-x-hidden">
      <SEO
        title={t('agencies.pageTitle')}
        description={t('agencies.pageDescription', { count: found.total ?? 0 })}
        canonical={`${window.location.origin}/agencies`}
        // Filtered views are internal search results; only the plain page is indexed.
        noindex={window.location.search.length > 1}
        type="website"
      />
      <AgenciesHeroBanner
        searchQuery={box.text}
        onSearchChange={box.type}
        onSearch={box.submit}
        totalAgencies={found.total}
        totalAgents={found.summary?.totalAgents}
        totalProperties={found.summary?.totalProperties}
        popularSearches={POPULAR.map((key) => t(`agencies.popularSearch.${key}`))}
      />

      <main className="w-full flex-grow">
        <div className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
          <AgencyFilterBar search={search} update={update} hasAgency={Boolean(ownAgencyId)} />

          <div className="mb-8 sm:mb-12">
            <div className="mb-5 sm:mb-8">
              <div className="flex items-center gap-3 mb-1.5 sm:mb-2">
                <h2 className="text-xl sm:text-2xl md:text-3xl font-bold text-neutral-900">
                  {t(mine ? 'agencies.yourAgency' : featured ? 'agencies.featuredAgencies' : 'agencies.topRealEstateAgencies')}
                </h2>
                {!found.isLoading && found.total !== undefined && (
                  <span className="text-xs sm:text-sm text-white bg-primary px-2.5 py-1 rounded-full font-semibold">{found.total}</span>
                )}
              </div>
              <p className="min-h-5 text-neutral-500 text-xs sm:text-sm" aria-live="polite">
                {!search.q || mine
                  ? t('agencies.browseAgencies')
                  : !found.isLoading && t('agencies.showingMatching', { count: found.total ?? 0, query: search.q })}
              </p>
              {found.summary && found.agencies.length > 0 && <AgencyStatsRow summary={found.summary} />}
            </div>
            <AgencyResults found={found} searching={isNarrowed(search) && !mine} mine={mine} onCreate={createAgency} onClear={clear} />
          </div>

          <CreateAgencyCta onCreate={createAgency} />
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default AgenciesListPage;
