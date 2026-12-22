import React from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { fadeUpVariants } from './fadeUp';

interface DirectoryPaginationProps {
  page: number;
  totalPages: number;
  onPage: (page: number) => void;
}

const DirectoryPagination: React.FC<DirectoryPaginationProps> = ({ page, totalPages, onPage }) => {
  const { t } = useTranslation('businessDirectory');

  return (
    <motion.div
      className="flex justify-center items-center gap-2 sm:gap-3 mt-8 sm:mt-10"
      variants={fadeUpVariants}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true }}
    >
      <motion.button
        type="button"
        onClick={() => onPage(page - 1)}
        disabled={page <= 1}
        className="px-3 sm:px-5 py-2 sm:py-2.5 bg-white border border-neutral-200 hover:bg-neutral-50 rounded-full text-xs sm:text-sm font-medium disabled:opacity-40 disabled:cursor-not-allowed hover:bg-primary hover:text-white hover:border-primary transition-all duration-300"
        whileHover={page > 1 ? { scale: 1.03 } : {}}
        whileTap={page > 1 ? { scale: 0.97 } : {}}
      >
        {t('pagination.previous')}
      </motion.button>
      <span className="text-xs sm:text-sm text-neutral-500 font-medium whitespace-nowrap">
        {t('pagination.pageOf', { page, totalPages })}
      </span>
      <motion.button
        type="button"
        onClick={() => onPage(page + 1)}
        disabled={page >= totalPages}
        className="px-3 sm:px-5 py-2 sm:py-2.5 bg-white border border-neutral-200 hover:bg-neutral-50 rounded-full text-xs sm:text-sm font-medium disabled:opacity-40 disabled:cursor-not-allowed hover:bg-primary hover:text-white hover:border-primary transition-all duration-300"
        whileHover={page < totalPages ? { scale: 1.03 } : {}}
        whileTap={page < totalPages ? { scale: 0.97 } : {}}
      >
        {t('pagination.next')}
      </motion.button>
    </motion.div>
  );
};

export default DirectoryPagination;
