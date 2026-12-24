/** The My Listings tab: the seller's listings with their filters, actions and dialogs. */
import React from 'react';
import { useTranslation } from 'react-i18next';
import { useAppContext } from '@/src/app/providers/AppContext';
import { canActAsAgent } from '../../domain/myListings';
import { useMyListingMutations } from '../hooks/useMyListingMutations';
import { useUnfinishedListingDrafts } from '../hooks/useUnfinishedListingDrafts';
import { useMyListingsList } from '../hooks/myListings/useMyListingsList';
import { useMyListingsDialogs } from '../hooks/myListings/useMyListingsDialogs';
import { useRenewalStatuses } from '../hooks/myListings/useRenewalStatuses';
import { useLoadMoreSentinel } from '../hooks/myListings/useLoadMoreSentinel';
import { MyListingsFilters } from './myListings/MyListingsFilters';
import { MyListingsHeader } from './myListings/MyListingsHeader';
import { MyListingsDialogs } from './myListings/MyListingsDialogs';
import { MyListingsResults } from './myListings/MyListingsResults';
import { LocalDraftNotice } from './myListings/LocalDraftNotice';

const MyListings: React.FC<{ sellerId: string }> = () => {
    const { t } = useTranslation(['rental', 'common', 'seller', 'account']);
    const { state } = useAppContext();
    const currentUser = state.currentUser;
    const { list, visible, reload, loadMore, filters } = useMyListingsList();
    const { counts } = list;
    const mutations = useMyListingMutations({
        listings: list.listings, setListings: list.setListings, setCounts: list.setCounts, refetch: reload,
    });
    const dialogs = useMyListingsDialogs(list.listings, mutations, t);
    const renewalStatuses = useRenewalStatuses(list.listings);
    const sentinelRef = useLoadMoreSentinel(
        list.hasMore && !list.isLoading && !list.isFetchingNextPage, list.listings.length, loadMore,
    );
    const { drafts: localDrafts, discardDraft } = useUnfinishedListingDrafts(currentUser?.id);

    // Counts across all the seller's listings (from the server, not just the loaded chunks).
    const roleCounts = { all: counts.all, private_seller: counts.private_seller, agent: counts.agent };
    const listingTypeCounts = { all: counts.all, sale: counts.sale, rent: counts.rent };
    const draftsTab = filters.status === 'draft';
    const drafts = localDrafts.map(d => <LocalDraftNotice key={d.kind} draft={d} onDiscard={discardDraft} />);

    return (
        <div className="space-y-6">
            <MyListingsDialogs
                dialog={dialogs.dialog}
                agencyName={currentUser?.agencyName}
                onClose={dialogs.close}
                onConfirm={dialogs.confirm}
                onRentedUntil={dialogs.setRentedUntil}
                onChanged={reload}
            />
            <MyListingsHeader count={counts.all} />
            {/* Device drafts: listed in the Drafts tab instead when it is open */}
            {!draftsTab && drafts}
            <MyListingsFilters
                search={filters.search}
                onSearch={filters.setSearch}
                status={filters.status}
                onStatus={filters.setStatus}
                listingType={filters.listingType}
                onListingType={filters.setListingType}
                listingTypeCounts={listingTypeCounts.sale > 0 && listingTypeCounts.rent > 0 ? listingTypeCounts : null}
                role={filters.role}
                onRole={filters.setRole}
                roleCounts={roleCounts.private_seller > 0 && roleCounts.agent > 0 ? roleCounts : null}
            />
            {draftsTab && localDrafts.length > 0 && <div className="space-y-4">{drafts}</div>}
            <MyListingsResults
                listings={visible}
                isError={list.isError}
                isLoading={list.isLoading}
                isLoadingMore={list.isFetchingNextPage}
                hasMore={list.hasMore}
                sentinelRef={sentinelRef}
                showsDraftsOnly={draftsTab && localDrafts.length > 0}
                empty={{ hasAny: counts.all > 0, roleFiltered: filters.role !== 'all', statusFiltered: filters.status !== 'all' }}
                canReassignToAgency={canActAsAgent(currentUser)}
                renewalStatuses={renewalStatuses}
                pending={mutations.pending}
                feedback={mutations.feedback}
                onAction={dialogs.onAction}
                onDelete={dialogs.askDelete}
                onDismissFeedback={mutations.dismiss}
                onRetry={reload}
                onLoadMore={loadMore}
            />
        </div>
    );
};

export default MyListings;
