/** The listings, or what stands in for them: a load error, placeholders, or an empty state. */
import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Property } from '@/src/shared/types/models';
import ListingCardSkeleton from './ListingCardSkeleton';
import type { ListingActionId, RenewalStatus } from '../../../domain/listingActions';
import { MyListingCard } from './MyListingCard';
import { MyListingsEmpty } from './MyListingsEmpty';

type CardProps = React.ComponentProps<typeof MyListingCard>;

interface Props {
    listings: Property[];
    isError: boolean;
    isLoading: boolean;
    isLoadingMore: boolean;
    hasMore: boolean;
    sentinelRef: React.Ref<HTMLDivElement>;
    /** Nothing at all to show here, the device drafts are listed instead. */
    showsDraftsOnly: boolean;
    empty: React.ComponentProps<typeof MyListingsEmpty>;
    canReassignToAgency: boolean;
    renewalStatuses: Record<string, RenewalStatus>;
    pending: Record<string, CardProps['pendingTask']>;
    feedback: Record<string, CardProps['feedback']>;
    onAction: (action: ListingActionId, id: string) => void;
    onDelete: (id: string) => void;
    onDismissFeedback: CardProps['onDismissFeedback'];
    onRetry: () => void;
    onLoadMore: () => void;
}

export const MyListingsResults: React.FC<Props> = (p) => {
    const { t } = useTranslation(['seller', 'common']);
    if (p.isError) {
        return (
            <div role="alert" className="flex flex-col items-center gap-3 rounded-2xl border border-red-200 bg-red-50 p-8 text-center">
                <p className="font-semibold text-red-800">{t('seller:myListings.loadError', "Your listings couldn't be loaded.")}</p>
                <button
                    type="button"
                    onClick={p.onRetry}
                    className="min-h-[44px] rounded-lg bg-primary px-5 text-sm font-semibold text-white hover:bg-primary-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                >
                    {t('seller:myListings.actionError.retry', 'Try again')}
                </button>
            </div>
        );
    }
    if (p.isLoading) {
        return <div className="space-y-4"><ListingCardSkeleton /><ListingCardSkeleton /><ListingCardSkeleton /></div>;
    }
    if (p.listings.length === 0) {
        // Everything loaded so far was filtered out locally: fetch the next chunk.
        if (p.hasMore) return <div ref={p.sentinelRef} className="flex justify-center py-4"><ListingCardSkeleton /></div>;
        return p.showsDraftsOnly ? null : <MyListingsEmpty {...p.empty} />;
    }
    return (
        <div className="space-y-4">
            {p.listings.map(prop => (
                <MyListingCard
                    key={prop.id}
                    property={prop}
                    canReassignToAgency={p.canReassignToAgency}
                    renewalStatus={p.renewalStatuses[prop.id] || null}
                    pendingTask={p.pending[prop.id] ?? null}
                    feedback={p.feedback[prop.id] ?? null}
                    onAction={p.onAction}
                    onDelete={p.onDelete}
                    onDismissFeedback={p.onDismissFeedback}
                />
            ))}
            {p.hasMore && (
                <div ref={p.sentinelRef} className="flex justify-center py-4">
                    {p.isLoadingMore ? <ListingCardSkeleton /> : (
                        <button onClick={p.onLoadMore} className="px-6 py-2 border border-neutral-300 text-neutral-700 font-semibold rounded-lg hover:bg-neutral-100 text-sm">
                            {t('common:loadMore', 'Load more')}
                        </button>
                    )}
                </div>
            )}
        </div>
    );
};
