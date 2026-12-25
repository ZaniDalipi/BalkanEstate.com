import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { getAdminBusinessListings, deleteAdminBusinessListing } from '../../data/businessListingAdminApi';
import { adminKeys } from '../../data/adminKeys';
import { useConfirmation } from '@/src/shared/hooks/useConfirmation';
import { messageOf } from '../../domain/errorMessage';
import { businessListingPageParams, listingIdOf, type AdminBusinessListing } from '../../domain/adminBusinessListing';

type Page = Awaited<ReturnType<typeof getAdminBusinessListings<AdminBusinessListing>>>;
const NO_LISTINGS: AdminBusinessListing[] = [];

/**
 * The admin business-listing table: a page of listings for the search (a
 * query; typing asks again, as before), and delete, which asks first and
 * then takes the row out of the cached page. The error line can be
 * dismissed; a success line clears after 3 seconds.
 */
export function useBusinessListingAdmin() {
  const { t } = useTranslation(['admin', 'businessDirectory']);
  const { confirm } = useConfirmation();
  const queryClient = useQueryClient();
  const [page, setPageState] = useState(1);
  const [search, setSearchState] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);
  const [dismissedLoadError, setDismissedLoadError] = useState<unknown>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const pageKey = adminKeys.businessListingPage(page, search);
  const list = useQuery({
    queryKey: pageKey,
    queryFn: () => getAdminBusinessListings<AdminBusinessListing>(businessListingPageParams(page, search)),
    placeholderData: keepPreviousData,
  });

  useEffect(() => {
    if (successMessage) {
      const timer = setTimeout(() => setSuccessMessage(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [successMessage]);

  // A new page or search starts without the last action's error, as a new load did.
  const setPage = (next: number | ((p: number) => number)) => { setActionError(null); setPageState(next); };
  const setSearch = (next: string) => { setActionError(null); setSearchState(next); };

  const loadError = list.error && list.error !== dismissedLoadError
    ? messageOf(list.error) || 'Failed to fetch business listings'
    : null;

  const handleDelete = async (listing: AdminBusinessListing) => {
    const confirmed = await confirm({
      title: t('admin:ui.businessListingManager.deleteBusinessListing', 'Delete Business Listing'),
      message: `Are you sure you want to delete "${listing.name}"? This action cannot be undone.`,
      confirmLabel: 'Delete',
      cancelLabel: 'Cancel',
      type: 'danger',
    });
    if (!confirmed) return;

    try {
      await deleteAdminBusinessListing(listingIdOf(listing));
      queryClient.setQueryData<Page>(pageKey, (old) => old && {
        ...old,
        listings: (old.listings || []).filter(l => listingIdOf(l) !== listingIdOf(listing)),
        total: (old.total || 0) - 1,
      });
      setSuccessMessage(`"${listing.name}" deleted successfully`);
    } catch (err) {
      setActionError(messageOf(err) || 'Failed to delete listing');
    }
  };

  /** Searching goes back to page 1, or asks again when already there. */
  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (page === 1) void list.refetch();
    else setPage(1);
  };

  return {
    listings: list.data?.listings || NO_LISTINGS,
    total: list.data?.total || 0,
    totalPages: list.data?.totalPages || 1,
    page,
    setPage,
    search,
    setSearch,
    isLoading: list.isFetching,
    error: actionError ?? loadError,
    dismissError: () => { setActionError(null); setDismissedLoadError(list.error); },
    successMessage,
    handleDelete,
    handleSearchSubmit,
  };
}
