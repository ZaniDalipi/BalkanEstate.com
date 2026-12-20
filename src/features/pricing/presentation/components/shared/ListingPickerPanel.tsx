import React from 'react';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import ListingChoiceGrid from './ListingChoiceGrid';
import type { UserListing } from '../../../domain/pricingTypes';
import type { PricingT } from './pricingT';

interface Props {
  t: PricingT;
  title: string;
  onClose: () => void;
  /** The close button's look (the two sections differ). */
  closeButton: { className: string; glyph: string };
  dispatch: (action: { type: 'TOGGLE_AUTH_MODAL'; payload: { isOpen: boolean; view: 'login' } }) => void;
  isAuthenticated: boolean;
  loadingListings: boolean;
  userListings: UserListing[];
  selectedListing: UserListing | null;
  onSelectListing: (listing: UserListing) => void;
  /** Shown above the listings (the listing promotion's own duration choice). */
  beforeListings?: React.ReactNode;
  purchase: { price: number; duration: number; barClassName: string; buttonClassName: string; onPurchase: () => void };
}

/**
 * Choosing which listing a promotion or offer is for: sign in, the listings (or a
 * link to create one), then the price and the purchase button.
 */
const ListingPickerPanel: React.FC<Props> = ({
  t, title, onClose, closeButton, dispatch, isAuthenticated, loadingListings, userListings,
  selectedListing, onSelectListing, beforeListings, purchase,
}) => (
  <div className="mb-8 bg-white rounded-2xl border border-gray-200 p-6 shadow-lg">
    <div className="flex items-center justify-between mb-4">
      <h4 className="text-lg font-bold text-gray-900">{title}</h4>
      <button onClick={onClose} className={closeButton.className}>
        {closeButton.glyph}
      </button>
    </div>

    {!isAuthenticated ? (
      <div className="text-center py-8">
        <p className="text-gray-600 mb-4">{t('pricing:listing.loginRequired', 'Please log in to see your listings')}</p>
        <button
          onClick={() => dispatch({ type: 'TOGGLE_AUTH_MODAL', payload: { isOpen: true, view: 'login' } })}
          className="px-6 py-2.5 bg-primary text-white rounded-xl font-medium hover:bg-primary-dark transition-colors"
        >
          {t('common:login', 'Log In')}
        </button>
      </div>
    ) : loadingListings ? (
      <div className="flex items-center justify-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-primary/20 border-t-primary"></div>
      </div>
    ) : userListings.length === 0 ? (
      <div className="text-center py-8">
        <p className="text-gray-600 mb-4">{t('pricing:listing.noListings', 'You don\'t have any listings yet')}</p>
        <button
          onClick={() => navigate(paths.createListing())}
          className="px-6 py-2.5 bg-secondary text-white rounded-xl font-medium hover:bg-opacity-90 transition-colors"
        >
          {t('pricing:listing.createListing', '+ Create Listing')}
        </button>
      </div>
    ) : (
      <>
        {beforeListings}
        <ListingChoiceGrid listings={userListings} selected={selectedListing} onSelect={onSelectListing} />
        {selectedListing && (
          <div className={`mt-6 flex items-center justify-between p-4 rounded-xl border ${purchase.barClassName}`}>
            <div>
              <p className="text-sm text-gray-600">{t('pricing:listing.promotingLabel', 'Promoting:')} <span className="font-medium text-gray-900">{selectedListing.address}</span></p>
              <p className="text-lg font-bold text-gray-900">
                €{purchase.price} {t('pricing:listing.forDaysCount', 'for {{count}} days', { count: purchase.duration })}
              </p>
            </div>
            <button
              onClick={purchase.onPurchase}
              className={`px-6 py-3 text-white rounded-xl font-bold transition-all shadow-lg ${purchase.buttonClassName}`}
            >
              {t('pricing:listing.purchase', 'Purchase')}
            </button>
          </div>
        )}
      </>
    )}
  </div>
);

export default ListingPickerPanel;
