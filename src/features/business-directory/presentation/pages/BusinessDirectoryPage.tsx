import React, { lazy, Suspense } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAppContext } from '@/src/app/providers/AppContext';
import { goBack, navigate } from '@/src/app/router/navigation';
import { paths, type BusinessDirectoryTab } from '@/src/app/router/paths';
import { listingTypeFromQuery } from '../../domain/listingTypeFromQuery';
import BusinessDetailPage from '../components/BusinessDetailPage';
import BusinessDirectory from '../components/BusinessDirectory';
import ListingFormSkeleton from '../components/listingForm/ListingFormSkeleton';

// Lazy, like the edit form: the form body they share is then one chunk of its own,
// not part of this page that editing from My Account would have to download.
const CreateBusinessListingForm = lazy(() => import('../components/CreateBusinessListingForm'));

interface BusinessDirectoryPageProps {
  selectedListingId?: string | null;
  /** The tab the URL names; the "all" tab when absent. */
  initialTab?: BusinessDirectoryTab;
  /** `/business-directory/new`: the create form (signed in only; signed out sees the list) */
  creating?: boolean;
}

/** One listing, the create form, or the list: whichever the URL names. */
const BusinessDirectoryPage: React.FC<BusinessDirectoryPageProps> = ({ selectedListingId, initialTab, creating = false }) => {
  const { state } = useAppContext();
  const [searchParams] = useSearchParams();
  // To wherever the visitor came from; the directory only when there is no
  // history to return to (a shared link, a fresh tab).
  const back = () => goBack(paths.businessDirectory());

  if (selectedListingId) return <BusinessDetailPage listingId={selectedListingId} onBack={back} />;
  if (creating && state.currentUser) {
    return (
      <Suspense fallback={<ListingFormSkeleton />}>
        <CreateBusinessListingForm
          onBack={back}
          // Replace, so Back does not return to an emptied form
          onSuccess={() => navigate(paths.businessDirectory('mine'), { replace: true })}
          initialType={listingTypeFromQuery(searchParams.get('type'))}
        />
      </Suspense>
    );
  }
  return <BusinessDirectory tab={initialTab ?? 'all'} />;
};

export default BusinessDirectoryPage;
