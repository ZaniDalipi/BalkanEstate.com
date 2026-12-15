/** The screen after the listing is saved. */
import React from 'react';
import { useTranslation } from 'react-i18next';
import { LISTING_NS } from './listingFormState';
import { ErrorBoundary } from '@/src/app/components/ErrorBoundary';
import ListingSuccessCelebration from '../ListingSuccessCelebration';

const ListingSuccessStep: React.FC<{ isEdit: boolean }> = ({ isEdit }) => {
    const { t } = useTranslation(LISTING_NS);
    // The listing is already saved by this point, so a crash in the
    // celebration must never be what the seller is left looking at: fall
    // back to the plain confirmation and let the redirect carry on.
    return (
        <ErrorBoundary
            level="feature"
            fallback={
                <div className="text-center py-12 min-h-[40vh] flex flex-col items-center justify-center" aria-live="polite">
                    <h3 className="text-2xl font-semibold tracking-tight text-neutral-900">
                        {isEdit
                            ? t('newListing:success.updatedTitle', 'Listing updated')
                            : t('newListing:success.publishedTitle', 'Your listing is live')}
                    </h3>
                    <p className="text-neutral-500 mt-2">
                        {t('newListing:success.redirecting', 'Taking you to your dashboard...')}
                    </p>
                </div>
            }
        >
            <ListingSuccessCelebration isEdit={isEdit} />
        </ErrorBoundary>
    );
};

export default ListingSuccessStep;
