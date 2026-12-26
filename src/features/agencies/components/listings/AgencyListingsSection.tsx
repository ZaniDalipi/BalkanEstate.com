import React, { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useReducedMotion } from 'framer-motion';
import type { Agency } from '@/src/shared/types/agency.types';
import { SoftIcon } from '@/src/shared/illustrations';
import { useAgencyListingChoice } from '../../hooks/useAgencyListingChoice';
import { useAgencyListings } from '../../hooks/useAgencyListings';
import { cardsOnPage, countOf, isNarrowed, LISTING_STATUSES, offersBothKinds, totalListings } from '../../domain/agencyListings';
import ListingFilters from './ListingFilters';
import ListingKindFilter from './ListingKindFilter';
import ListingResults from './ListingResults';
import ListingStatusTabs from './ListingStatusTabs';

interface AgencyListingsSectionProps {
  agencyId: string;
  /** Figures of everything the agency lists; undefined until they are in. */
  figures: Pick<Agency, 'listingCounts' | 'listingTypes'>;
}

/** The agency's listings: searched, filtered and sorted by the server, twenty at a time. */
const AgencyListingsSection: React.FC<AgencyListingsSectionProps> = ({ agencyId, figures }) => {
  const { t } = useTranslation(['agencyDetails', 'agents']);
  const { choice, choose } = useAgencyListingChoice();
  const found = useAgencyListings(agencyId, choice);
  const reduceMotion = useReducedMotion();
  const topRef = useRef<HTMLDivElement>(null);

  const narrowed = isNarrowed(choice);
  const everything = figures.listingCounts ?? (narrowed ? undefined : found.counts);
  const counts = found.counts ?? (narrowed ? undefined : everything);
  const statuses = LISTING_STATUSES.filter((status) =>
    status !== 'rented' || choice.status === 'rented' || (everything && countOf(everything, 'rented') > 0));

  // A link to a page the list no longer reaches shows its last page.
  const pages = found.isLoading ? undefined : found.pagination?.pages;
  useEffect(() => {
    if (pages && choice.page > pages) choose({ page: pages });
  }, [pages, choice.page, choose]);

  const goToPage = (page: number) => {
    choose({ page });
    topRef.current?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
  };

  const noneYet = choice.status === 'active'
    ? { title: t('agencyDetails:properties.noActiveListings'), hint: t('agencyDetails:properties.checkBackSoon') }
    : { title: t('agencyDetails:properties.noSoldProperties'), hint: t('agencyDetails:properties.soldWillAppear') };
  const noMatch = {
    title: t('agents:profilePage.listingsTab.noMatches', 'No properties match your search'),
    hint: t('agents:profilePage.listingsTab.noMatchesHint', 'Try a city, a property type, or part of the title.'),
  };

  return (
    <div ref={topRef} className="scroll-mt-20 bg-white rounded-2xl shadow-xl p-4 sm:p-6 md:p-8 border border-slate-100">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-3">
          <SoftIcon name="home" className="w-10 h-10 flex-shrink-0" />
          <div>
            <h2 className="text-xl font-bold text-slate-900">{t('agencyDetails:properties.portfolio', 'Property Portfolio')}</h2>
            {everything && (
              <p className="text-xs text-slate-500">
                {t('agencyDetails:properties.totalProperties', { count: totalListings(everything), defaultValue: '{{count}} total properties' })}
              </p>
            )}
          </div>
        </div>
        <ListingStatusTabs statuses={statuses} chosen={choice.status} counts={counts} onChoose={(status) => choose({ status })} />
      </div>

      <div className="space-y-4 mb-6">
        <ListingFilters choice={choice} choose={choose} types={figures.listingTypes} />
        {(choice.kind !== 'all' || (everything && offersBothKinds(everything))) && (
          <ListingKindFilter choice={choice} counts={counts} onChoose={(kind) => choose({ kind })} />
        )}
      </div>

      <ListingResults found={found} expected={cardsOnPage(narrowed ? undefined : everything, choice)} empty={narrowed || choice.kind !== 'all' ? noMatch : noneYet} onPage={goToPage} />
    </div>
  );
};

export default AgencyListingsSection;
