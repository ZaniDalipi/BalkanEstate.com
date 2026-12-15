import React from 'react';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import type { BusinessListing } from '@/src/shared/types/businessListing.types';
import { PlusIcon } from '@/constants';
import { SoftIcon } from '@/src/shared/illustrations';
import BusinessCard from '../BusinessCard';
import BusinessDirectoryMap from '../BusinessDirectoryMap';
import BusinessGridSkeleton from '../BusinessGridSkeleton';
import type { DirectoryViewMode } from './DirectoryActions';
import { cardVariants, containerVariants } from './directoryMotion';

interface DirectoryResultsProps {
  listings: BusinessListing[];
  loading: boolean;
  /** Changes with every filter, so each result set animates in. */
  resultsKey: string;
  viewMode: DirectoryViewMode;
  onOpen: (listing: BusinessListing) => void;
  onCreate: () => void;
}

/** One state at a time (loading, empty, map, grid): the old one leaves before the next enters. */
const DirectoryResults: React.FC<DirectoryResultsProps> = ({ listings, loading, resultsKey, viewMode, onOpen, onCreate }) => {
  const { t } = useTranslation('businessDirectory');
  const reduceMotion = useReducedMotion();
  return (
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
        <motion.div
          key="empty"
          className="text-center py-16 relative"
          initial={{ opacity: 0, scale: reduceMotion ? 1 : 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          <div className="relative">
            <SoftIcon name="store" className="block w-20 h-20 mx-auto mb-6" />
            <h3 className="text-xl font-bold text-neutral-800 mb-2">{t('empty.title')}</h3>
            <p className="text-neutral-500 mb-6 max-w-md mx-auto">{t('empty.description')}</p>
            <motion.button
              type="button"
              onClick={onCreate}
              className="liquid-tint inline-flex min-h-[48px] items-center gap-2 rounded-full px-6 py-3 font-semibold"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <PlusIcon className="w-4 h-4" />
              {t('cta.beFirst')}
            </motion.button>
          </div>
        </motion.div>
      ) : viewMode === 'map' ? (
        <motion.div
          key="map-view"
          className="h-[500px] sm:h-[600px] lg:h-[700px]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          <BusinessDirectoryMap listings={listings} onListingClick={onOpen} />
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
          {listings.map(listing => (
            <motion.div key={listing.id} variants={cardVariants}>
              <BusinessCard listing={listing} onClick={onOpen} />
            </motion.div>
          ))}
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default DirectoryResults;
