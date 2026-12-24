/** The title with the listing count, and the buttons to start a sale or rental listing. */
import React from 'react';
import { useTranslation } from 'react-i18next';
import { PencilIcon } from '@/src/shared/icons';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';

const NEW_BUTTON = 'flex-1 sm:flex-initial min-h-[44px] px-4 py-2.5 text-white font-semibold rounded-lg shadow-sm transition-colors flex items-center justify-center gap-2 text-sm';

export const MyListingsHeader: React.FC<{ count: number }> = ({ count }) => {
    const { t } = useTranslation('seller');
    return (
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
            <h3 className="text-xl sm:text-2xl font-bold text-neutral-800">{t('seller:myListings.titleWithCount', 'My Listings ({{count}})', { count })}</h3>
            <div className="flex flex-wrap gap-2">
                <button onClick={() => navigate(paths.createListing())} className={`${NEW_BUTTON} bg-primary hover:bg-primary-dark`}>
                    <PencilIcon className="w-4 h-4" />
                    <span>{t('seller:myListings.newSaleListing', 'New Sale Listing')}</span>
                </button>
                <button onClick={() => navigate(paths.createRental())} className={`${NEW_BUTTON} bg-blue-600 hover:bg-blue-700`}>
                    <PencilIcon className="w-4 h-4" />
                    <span>{t('seller:myListings.newRentalListing', 'New Rental Listing')}</span>
                </button>
            </div>
        </div>
    );
};
