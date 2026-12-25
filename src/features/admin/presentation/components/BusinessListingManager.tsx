import React from 'react';
import { useTranslation } from 'react-i18next';
import { MagnifyingGlassIcon } from '@/src/shared/icons';
import { SoftIcon } from '@/src/shared/illustrations';
import { useBusinessListingAdmin } from '../hooks/useBusinessListingAdmin';
import { listingIdOf } from '../../domain/adminBusinessListing';
import BusinessListingRow from './business-listings/BusinessListingRow';
import BusinessListingPager from './business-listings/BusinessListingPager';

/** Admin › Business listings: search the directory, page through it, delete a listing. */
const BusinessListingManager: React.FC = () => {
  const { t } = useTranslation(['admin', 'businessDirectory']);
  const {
    listings, total, totalPages, page, setPage, search, setSearch, isLoading, error, dismissError,
    successMessage, handleDelete, handleSearchSubmit,
  } = useBusinessListingAdmin();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <SoftIcon name="store" className="w-10 h-10 flex-shrink-0" />
          <div>
            <h1 className="text-xl font-bold text-neutral-900">{t('admin:ui.businessListingManager.businessListings', 'Business Listings')}</h1>
            <p className="text-sm text-neutral-500">{total} {t('admin:ui.businessListingManager.totalListings', 'total listings')}</p>
          </div>
        </div>

        {/* Search */}
        <form onSubmit={handleSearchSubmit} className="flex gap-2">
          <div className="relative">
            <MagnifyingGlassIcon className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('admin:ui.businessListingManager.searchByNameCity', 'Search by name, city...')}
              className="pl-9 pr-4 py-2 border border-neutral-300 rounded-lg text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary w-64"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors"
          >
            {t('admin:ui.businessListingManager.search', 'Search')}
          </button>
        </form>
      </div>

      {/* Messages */}
      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm flex items-center justify-between">
          <span>{error}</span>
          <button onClick={dismissError} className="text-red-400 hover:text-red-600">&times;</button>
        </div>
      )}
      {successMessage && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-700 text-sm">
          {successMessage}
        </div>
      )}

      {/* Table */}
      <div className="bg-white rounded-xl border border-neutral-200 overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center text-neutral-400">
            <div className="w-8 h-8 border-2 border-primary/30 border-t-primary rounded-full animate-spin mx-auto mb-3" />
            <p className="text-sm">{t('admin:ui.businessListingManager.loadingListings', 'Loading listings...')}</p>
          </div>
        ) : listings.length === 0 ? (
          <div className="p-12 text-center text-neutral-400">
            <SoftIcon name="store" className="w-10 h-10 mx-auto mb-3" />
            <p className="text-sm">{t('admin:ui.businessListingManager.noBusinessListingsFound', 'No business listings found')}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-neutral-50 border-b border-neutral-200">
                <tr>
                  <th className="text-left px-4 py-3 font-semibold text-neutral-600">{t('admin:ui.businessListingManager.business', 'Business')}</th>
                  <th className="text-left px-4 py-3 font-semibold text-neutral-600">{t('admin:ui.businessListingManager.owner', 'Owner')}</th>
                  <th className="text-left px-4 py-3 font-semibold text-neutral-600">{t('admin:ui.businessListingManager.category', 'Category')}</th>
                  <th className="text-left px-4 py-3 font-semibold text-neutral-600">{t('admin:ui.businessListingManager.location', 'Location')}</th>
                  <th className="text-left px-4 py-3 font-semibold text-neutral-600">{t('admin:ui.businessListingManager.type', 'Type')}</th>
                  <th className="text-left px-4 py-3 font-semibold text-neutral-600">{t('admin:ui.businessListingManager.views', 'Views')}</th>
                  <th className="text-right px-4 py-3 font-semibold text-neutral-600">{t('admin:ui.businessListingManager.actions', 'Actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {listings.map((listing) => (
                  <BusinessListingRow key={listingIdOf(listing)} listing={listing} handleDelete={handleDelete} />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && <BusinessListingPager page={page} totalPages={totalPages} setPage={setPage} />}
    </div>
  );
};

export default BusinessListingManager;
