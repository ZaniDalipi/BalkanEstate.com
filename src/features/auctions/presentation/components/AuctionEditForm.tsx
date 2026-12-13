import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { ListingAuction } from '@/src/shared/types/property.types';
import { auctionToForm, draftAuction, type AuctionError, type AuctionFormValues } from '../../domain/auctionDraft';
import { useSaveListingAuction } from '../hooks/useSaveListingAuction';
import AuctionFields from './AuctionFields';

interface AuctionEditFormProps {
  propertyId: string;
  /** The listing's auction as saved, with every detail. */
  saved: ListingAuction | null;
}

/**
 * The auction fields plus a Save button, for a listing that is already
 * published. Switching the auction off and saving removes it.
 */
const AuctionEditForm: React.FC<AuctionEditFormProps> = ({ propertyId, saved }) => {
  const { t } = useTranslation('property');
  const [value, setValue] = useState<AuctionFormValues | null>(() => auctionToForm(saved));
  const [error, setError] = useState<AuctionError | null>(null);
  const save = useSaveListingAuction(propertyId);
  const nothingToSave = value === null && saved === null;

  const onChange = (next: AuctionFormValues | null) => {
    setValue(next);
    setError(null);
    save.reset();
  };

  const submit = () => {
    if (value === null) {
      save.mutate(null);
      return;
    }
    const checked = draftAuction(value, new Date(), saved?.startsAt);
    if (checked.ok === false) {
      setError(checked.error);
      return;
    }
    save.mutate(checked.value);
  };

  const serverError = save.isError
    ? (save.error as { statusCode?: number } | null)?.statusCode === 400
      ? t('listingEvents.errors.auctionServerSave', { defaultValue: "The auction details can't be saved as they are. Check them and try again." })
      : t('openHouse.errors.generic', { defaultValue: 'Something went wrong. Please try again.' })
    : undefined;

  return (
    <div className="space-y-3">
      <AuctionFields value={value} onChange={onChange} error={error} />
      {serverError && <p role="alert" className="text-sm text-red-600">{serverError}</p>}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={submit}
          disabled={save.isPending || nothingToSave}
          className="min-h-[44px] rounded-lg bg-amber-600 px-4 text-sm font-semibold text-white hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {save.isPending
            ? t('listingEvents.savingAuction', { defaultValue: 'Saving…' })
            : t('listingEvents.saveAuction', { defaultValue: 'Save auction' })}
        </button>
        {save.isSuccess && (
          <p role="status" className="text-sm font-medium text-emerald-700">
            {save.variables === null
              ? t('listingEvents.auctionRemoved', { defaultValue: 'Auction removed from the listing.' })
              : t('listingEvents.auctionSaved', { defaultValue: 'Auction saved. Buyers see it on the listing, in search and on the map.' })}
          </p>
        )}
      </div>
    </div>
  );
};

export default AuctionEditForm;
