import React, { useCallback, useState } from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import Footer from '@/src/shared/components/layout/Footer';
import { useAppContext } from '@/src/app/providers/AppContext';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { SEO } from '@/src/shared/components/seo';
import { AdSlot } from '@/src/features/promo';
import { useSearchBox } from '@/src/shared/hooks/useSearchBox';
import type { BusinessListing } from '@/src/shared/types/businessListing.types';
import { generateBusinessSlug } from '@/src/shared/utils/slug';
import { useBusinessListings } from '../hooks';
import { useBusinessDirectory } from '../hooks/useBusinessDirectory';
import { useBusinessSearch } from '../hooks/useBusinessSearch';
import { useOffscreen } from '../hooks/useOffscreen';
import { MAX_LANYARDS } from './lanyardMembers';
import CategoryFilterChips from './CategoryFilterChips';
import DirectoryActions from './directory/DirectoryActions';
import DirectoryHero from './directory/DirectoryHero';
import DirectoryPagination from './directory/DirectoryPagination';
import DirectoryResults from './directory/DirectoryResults';
import DirectoryTabs, { type DirectoryTab } from './directory/DirectoryTabs';
import { fadeUpVariants } from './directory/fadeUp';
import FeaturedProfessionalsRail from './FeaturedProfessionalsRail';
import ListBusinessFab from './ListBusinessFab';
import { dialogActions } from '@/src/app/store/dialogsStore';

/** The featured professionals rail's own query: independent of the tab and filters below it. */
const PROFESSIONALS_FILTER = { listingType: 'individual' as const, limit: MAX_LANYARDS };

const openListing = (listing: BusinessListing) => navigate(paths.businessListing(generateBusinessSlug(listing)));

/** The directory's list: the tab is the link's path, the rest of the search its query. */
const BusinessDirectory: React.FC<{ tab: DirectoryTab }> = ({ tab }) => {
  const { t } = useTranslation('businessDirectory');
  const { state } = useAppContext();
  const signedIn = Boolean(state.currentUser);
  const { search, update } = useBusinessSearch();
  const goToPage = useCallback((page: number) => update({ page }, 'replace'), [update]);
  const found = useBusinessDirectory(tab, search, signedIn, goToPage);
  const box = useSearchBox(search.q, (text, history) => update({ q: text || null }, history));
  const { listings: professionals, isLoading: professionalsLoading } = useBusinessListings(PROFESSIONALS_FILTER);

  // The floating phone button shows while the inline one is out of view.
  const [listButton, setListButton] = useState<HTMLButtonElement | null>(null);
  const listButtonOffscreen = useOffscreen(listButton);

  /** Runs `action` for a signed-in visitor; asks anyone else to sign in. */
  const signedInOnly = (action: () => void): boolean => {
    if (signedIn) action();
    else dialogActions.openAuth('login');
    return signedIn;
  };
  const openTab = (next: DirectoryTab) => {
    const query = { q: search.q || undefined, category: search.category || undefined, view: search.view === 'map' ? 'map' : undefined };
    const open = () => navigate(paths.businessDirectory(next === 'all' ? undefined : next, query));
    if (next === 'mine') signedInOnly(open);
    else open();
  };
  const surprise = () =>
    signedInOnly(() => {
      const pick = found.listings[Math.floor(Math.random() * found.listings.length)];
      window.setTimeout(() => openListing(pick), 800);
    });
  const create = () => signedInOnly(() => navigate(paths.businessListingNew()));

  return (
    <div className="bg-neutral-50 min-h-screen">
      <SEO
        title={t('hero.title')}
        description={t('hero.subtitle')}
        canonical={`${window.location.origin}/business-directory`}
        // Filtered views are internal search results; only the plain page is indexed.
        noindex={tab === 'mine' || window.location.search.length > 1}
        type="website"
      />
      <DirectoryHero total={found.total} counts={found.counts} box={box} onCategory={(category) => update({ category })} />

      {/* Ad — horizontal leaderboard between the hero/stats and the listings */}
      <AdSlot page="business-directory" placement="in-content" className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 mt-8 mb-2" showPlaceholder />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        <motion.div
          className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4 mb-6"
          variants={fadeUpVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
        >
          <DirectoryTabs activeTab={tab} signedIn={signedIn} onTab={openTab} />
          <DirectoryActions
            view={search.view}
            onView={(view) => update({ view }, 'replace')}
            onSurprise={found.listings.length > 1 ? surprise : undefined}
            onCreate={create}
            listButtonRef={setListButton}
          />
        </motion.div>

        {/* Featured professionals: ID badges on lanyards. Always shown, on every
            tab and filter (its own query), with an invitation when there are none. */}
        {professionalsLoading ? (
          <div className="mb-6 h-[26rem]  rounded-2xl bg-white/70 sm:mb-8" aria-hidden="true" />
        ) : (
          <FeaturedProfessionalsRail
            listings={professionals}
            onListYourself={() => signedInOnly(() => navigate(paths.businessListingNew('individual')))}
            className="mb-6 sm:mb-8"
            showWhenEmpty
          />
        )}

        <motion.div variants={fadeUpVariants} initial="hidden" whileInView="visible" viewport={{ once: true }}>
          <CategoryFilterChips selected={search.category} onSelect={(category) => update({ category: category || null })} />
        </motion.div>

        <DirectoryResults
          {...found}
          view={search.view}
          onOpen={openListing}
          searching={tab !== 'mine' && Boolean(search.q || search.category)}
          onClear={() => {
            box.drop();
            update({ q: null, category: null });
          }}
          onRetry={found.retry}
          onCreate={create}
        />
        {found.totalPages > 1 && <DirectoryPagination page={search.page} totalPages={found.totalPages} onPage={(page) => update({ page })} />}
      </div>

      <Footer />
      <ListBusinessFab visible={listButtonOffscreen} onClick={create} />
    </div>
  );
};

export default BusinessDirectory;
