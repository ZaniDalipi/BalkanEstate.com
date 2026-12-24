import React, { lazy, Suspense } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowLeftIcon } from '@/src/shared/icons';
import { useAppContext } from '@/src/app/providers/AppContext';
import { useMyBusinessListings } from '../../hooks';
import { useBusinessDrafts } from '../../hooks/useBusinessDrafts';
import { useMyBusinessActions } from '../../hooks/useMyBusinessActions';
import BusinessDraftsSection from '../drafts/BusinessDraftsSection';
import MyBusinessCard from './MyBusinessCard';
import { MyBusinessesEmpty, MyBusinessesError, MyBusinessesHeader, MyBusinessesSkeleton } from './MyBusinessesStates';

const EditBusinessListingForm = lazy(() => import('../EditBusinessListingForm'));

const Spinner = () => (
  <div className="flex justify-center py-12"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div></div>
);

/** Account → My Businesses: the user's listings and drafts; a listing's edit form opens in place. */
const MyBusinessListings: React.FC = () => {
  const { t } = useTranslation('businessDirectory');
  const { listings, isLoading, error, refetch } = useMyBusinessListings(true);
  const actions = useMyBusinessActions(refetch);
  const userId = useAppContext().state.currentUser?.id;
  const { createDraft, editDrafts, discardCreateDraft } = useBusinessDrafts(
    userId,
    // Read again when returning from the edit form, which may have saved or cleared a draft
    actions.editing ? [] : listings.map(l => l.id),
  );

  if (isLoading) return <MyBusinessesSkeleton />;
  if (error) return <MyBusinessesError />;

  // Edit mode - show the edit form inline
  if (actions.editing) {
    return (
      <div>
        <button
          onClick={actions.stopEditing}
          className="inline-flex items-center gap-2 text-sm font-semibold text-neutral-600 hover:text-primary transition-colors mb-4"
        >
          <ArrowLeftIcon className="w-4 h-4" />
          {t('businessDirectory:myBusinesses.backToList', 'Back to My Businesses')}
        </button>
        <Suspense fallback={<Spinner />}>
          <EditBusinessListingForm listing={actions.editing} onBack={actions.stopEditing} onSuccess={actions.editSaved} />
        </Suspense>
      </div>
    );
  }

  return (
    <div>
      <MyBusinessesHeader count={listings.length} onCreate={actions.createNew} />
      <BusinessDraftsSection draft={createDraft} onDiscard={discardCreateDraft} />

      {/* Empty state (a draft in progress already says how to go on) */}
      {listings.length === 0 && !createDraft && <MyBusinessesEmpty onCreate={actions.createNew} />}

      {listings.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {listings.map((listing) => (
            <MyBusinessCard
              key={listing.id}
              listing={listing}
              onView={actions.view}
              onEdit={actions.startEditing}
              onDelete={actions.remove}
              hasDraft={listing.id in editDrafts}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default MyBusinessListings;
