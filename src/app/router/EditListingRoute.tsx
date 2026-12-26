import React, { lazy, useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAppContext } from '@/context/AppContext';
import type { Property } from '@/types';
import { getProperty, propertyKeys } from '@/src/features/properties/api';
import { RouteLoader } from '@/src/shared/components/ui/RouteLoader';
import { localizePath } from './navigation';
import { paths } from './paths';

const SellerDashboard = lazy(() => import('@/src/features/seller/components/SellerDashboard'));
const EditNotAllowed = lazy(() => import('@/src/features/seller/components/EditNotAllowed'));

/** `/edit-listing/:propertyId`: the form, for the person who published the listing. */
export const EditListingRoute: React.FC = () => {
  const { propertyId = '' } = useParams();
  const account = useAppContext().state.currentUser?.id ?? '';
  // The form starts from the full, fresh listing. A card's copy (passed in
  // route state) is a search-list shape without the auction venue, link and
  // terms, so editing from it and saving again would erase them.
  // Asked again after signing in: whose listing it is depends on who asks.
  const { data, isError, isFetchedAfterMount } = useQuery({
    queryKey: [...propertyKeys.detail(propertyId), account],
    queryFn: () => getProperty(propertyId),
    enabled: !!propertyId,
    placeholderData: undefined,
    staleTime: 0,
    refetchOnMount: 'always',
  });

  // The form edits the listing as it was when the page opened. Saving refreshes
  // the cached listing; handing that new copy to the form re-seeded it and put
  // the editor back over the success screen until the redirect fired (and a
  // background refetch mid-edit would wipe the seller's changes). For the same
  // reason an open form stays when the session runs out.
  const [opened, setOpened] = useState<Property | undefined>(undefined);
  const [openedFor, setOpenedFor] = useState('');
  const fresh = isFetchedAfterMount ? data : undefined;
  if (fresh && fresh !== opened && (openedFor !== propertyId || !opened?.isMine)) {
    setOpened(fresh);
    setOpenedFor(propertyId);
  }

  const property = openedFor === propertyId ? opened : undefined;
  // A listing that cannot be loaded cannot be edited: back to the search.
  if (isError && !property) return <Navigate replace to={localizePath(paths.search())} />;
  if (!property) return <RouteLoader />;
  // Said before the form opens, not after everything was typed. The server checks it again when saving.
  if (!property.isMine) return <EditNotAllowed propertyId={property.id} signedIn={account !== ''} />;
  return <SellerDashboard key={property.id} propertyToEdit={property} />;
};
