import React from 'react';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion, type Variants } from 'framer-motion';
import type { BusinessListing } from '@/src/shared/types/businessListing.types';
import BusinessCard from '../BusinessCard';
import BusinessDirectoryMap from '../BusinessDirectoryMap';
import BusinessGridSkeleton from '../BusinessGridSkeleton';
import DirectoryEmpty, { type DirectoryEmptyProps } from './DirectoryEmpty';

const containerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.05 },
  },
};

const cardVariants: Variants = {
  hidden: { opacity: 0, y: 24, scale: 0.97 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { type: 'spring', stiffness: 300, damping: 28 },
  },
};

interface DirectoryResultsProps extends DirectoryEmptyProps {
  listings: BusinessListing[];
  total: number;
  loading: boolean;
  view: 'grid' | 'map';
  /** Names the search, so new results enter as new. */
  resultsKey: string;
  onOpen: (listing: BusinessListing) => void;
}

const DirectoryResults: React.FC<DirectoryResultsProps> = ({
  listings, total, loading, view, resultsKey, onOpen, searching, failed, onClear, onRetry, onCreate,
}) => {
  const { t } = useTranslation('businessDirectory');

  return (
    <>
      {/* Results count: a placeholder bar while loading keeps the line's height */}
      <div className="mb-4 flex min-h-5 items-center" aria-live="polite">
        {loading ? (
          <div className="h-3 w-32 animate-pulse rounded bg-neutral-200" />
        ) : (
          <p className="text-xs text-neutral-500 sm:text-sm">
            {t('results.showing', { count: total })}
          </p>
        )}
      </div>

      {/* One state at a time (loading, grid, map, empty): the old one leaves before the next enters */}
      <AnimatePresence mode="wait" initial={false}>
        {loading ? (
          <motion.div
            key="loading"
            role="status"
            aria-label={t('results.loading', 'Loading businesses')}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
          >
            <BusinessGridSkeleton />
          </motion.div>
        ) : listings.length === 0 ? (
          <DirectoryEmpty key="empty" searching={searching} failed={failed} onClear={onClear} onRetry={onRetry} onCreate={onCreate} />
        ) : view === 'map' ? (
          <motion.div
            key="map-view"
            className="h-[500px] sm:h-[600px] lg:h-[700px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            <BusinessDirectoryMap
              listings={listings}
              onListingClick={onOpen}
            />
          </motion.div>
        ) : (
          <motion.div
            key={`listings-${resultsKey}`}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5"
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            exit={{ opacity: 0, transition: { duration: 0.15 } }}
          >
            {listings.map((listing) => (
              <motion.div key={listing.id} variants={cardVariants}>
                <BusinessCard
                  listing={listing}
                  onClick={onOpen}
                />
              </motion.div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default DirectoryResults;
