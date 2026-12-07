import React, { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useProperty } from '@/src/features/properties/hooks/useProperty';
import EventIcon from '@/src/features/listing-events/components/EventIcon';
import { formatEventMoment } from '@/src/features/listing-events/utils/eventFormat';
import type { ListingAuction } from '@/src/shared/types/property.types';
import AuctionEditForm from './AuctionEditForm';

interface ManageAuctionProps {
  propertyId: string;
  /** What the list knows (dates only); the full details load on opening. */
  auction?: ListingAuction | null;
}

/** Placeholder shaped like the switch row and two fields. */
const AuctionFormPlaceholder: React.FC = () => (
  <div aria-hidden="true" className="space-y-3 rounded-xl border border-neutral-200 p-4">
    <div className="h-5 w-1/3 rounded bg-neutral-200 motion-safe:animate-shimmer" />
    <div className="h-4 w-2/3 rounded bg-neutral-100 motion-safe:animate-shimmer" />
    <div className="grid grid-cols-2 gap-3">
      <div className="h-11 rounded-lg bg-neutral-100 motion-safe:animate-shimmer" />
      <div className="h-11 rounded-lg bg-neutral-100 motion-safe:animate-shimmer" />
    </div>
  </div>
);

/**
 * On a seller's own listing: an optional, collapsed "Auction" row. Opening it
 * loads the listing's auction and lets them add, change or remove it without
 * going through the whole edit form.
 */
const ManageAuction: React.FC<ManageAuctionProps> = ({ propertyId, auction }) => {
  const { t, i18n } = useTranslation('property');
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const { property, isLoading, error, refetch } = useProperty(propertyId, { enabled: open, enablePolling: false });
  const when = auction ? formatEventMoment(auction.startsAt, i18n.language) : null;

  return (
    <div className="border-t border-neutral-100 pt-2">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((o) => !o)}
        className="flex min-h-[44px] w-full items-center justify-between gap-2 text-left text-sm font-semibold text-neutral-800"
      >
        <span className="flex min-w-0 items-center gap-2">
          <EventIcon kind="auction" className="h-5 w-5 shrink-0 text-amber-600" />
          <span className="min-w-0">
            {t('listingEvents.auction', { defaultValue: 'Auction' })}{' '}
            {when
              ? <span className="font-normal text-amber-700">· {when.day} {when.time}</span>
              : <span className="font-normal text-neutral-500">{t('openHouse.optional', { defaultValue: '(optional)' })}</span>}
          </span>
        </span>
        <span aria-hidden="true" className={`transition-transform ${open ? 'rotate-180' : ''}`}>▾</span>
      </button>

      {open && (
        <div id={panelId} className="pb-2">
          {isLoading && <AuctionFormPlaceholder />}
          {error && !isLoading && (
            <div role="alert" className="flex flex-wrap items-center gap-3 text-sm text-red-600">
              {t('openHouse.errors.generic', { defaultValue: 'Something went wrong. Please try again.' })}
              <button type="button" onClick={() => refetch()} className="min-h-[44px] rounded-lg border border-neutral-300 px-3 font-semibold text-neutral-700 hover:bg-neutral-50">
                {t('listingEvents.retry', { defaultValue: 'Try again' })}
              </button>
            </div>
          )}
          {property && !isLoading && (
            <div className="motion-safe:animate-fade-in">
              <AuctionEditForm propertyId={propertyId} saved={property.auction ?? null} />
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default ManageAuction;
