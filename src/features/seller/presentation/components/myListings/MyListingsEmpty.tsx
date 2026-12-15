/** Nothing to show: how to start, or which filter to widen. */
import React from 'react';
import { useTranslation } from 'react-i18next';

export const MyListingsEmpty: React.FC<{ hasAny: boolean; roleFiltered: boolean; statusFiltered: boolean }> = ({ hasAny, roleFiltered, statusFiltered }) => {
    const { t } = useTranslation('account');
    return (
        <div className="text-center p-12 border-2 border-dashed rounded-lg bg-neutral-50">
            {hasAny ? (
                <>
                    <h4 className="text-xl font-semibold text-neutral-700">{t('account:ui.myListings.noListingsFound', 'No Listings Found')}</h4>
                    <p className="text-neutral-500 mt-2">
                        {t('account:ui.myListings.noPropertiesMatchTheCurrent', 'No properties match the current filters.')}
                        {roleFiltered && t('account:ui.myListings.trySelectingAllListings', ' Try selecting "All Listings".')}
                        {statusFiltered && t('account:ui.myListings.trySelectingAllStatus', ' Try selecting "All" status.')}
                    </p>
                </>
            ) : (
                <>
                    <h4 className="text-xl font-semibold text-neutral-700">{t('account:ui.myListings.noListingsYet', 'No Listings Yet')}</h4>
                    <p className="text-neutral-500 mt-2">{t('account:ui.myListings.clickAddNewListingTo', 'Click "Add New Listing" to get started.')}</p>
                </>
            )}
        </div>
    );
};
