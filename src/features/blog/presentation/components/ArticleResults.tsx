import React from 'react';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import { SoftIcon } from '@/src/shared/illustrations';
import type { ArticleListItem, ArticlesResponse } from '../../domain/article';
import ArticleCard from './ArticleCard';

interface ArticleResultsProps {
  articles: ArticleListItem[];
  pagination?: ArticlesResponse['pagination'];
  isLoading: boolean;
  error: Error | null;
  page: number;
  /** Changes whenever the filters change, so the grid fades to the new list. */
  listKey: string;
  onPageChange: (page: number) => void;
  onTagClick: (tag: string) => void;
}

/** The article grid with its loading, error and empty states and the pager. */
const ArticleResults: React.FC<ArticleResultsProps> = ({
  articles, pagination, isLoading, error, page, listKey, onPageChange, onTagClick,
}) => {
  const { t } = useTranslation('blog');

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
        {[...Array(6)].map((_, i) => (
          <div key={i} className="h-80 bg-neutral-200 rounded-2xl animate-pulse" />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-12 text-slate-600">
        <p className="text-sm sm:text-base">{t('error', 'Failed to load articles')}</p>
      </div>
    );
  }

  if (articles.length === 0) {
    return (
      <div className="text-center py-16 text-slate-400">
        <SoftIcon name="clipboard" className="w-14 h-14 mx-auto mb-4 opacity-70" />
        <p className="text-sm sm:text-base font-medium">{t('noArticles', 'No articles found')}</p>
        <p className="text-xs text-slate-300 mt-1">{t('blog:ui.blogPage.tryAdjustingYourFilters', 'Try adjusting your filters')}</p>
      </div>
    );
  }

  return (
    <>
      <AnimatePresence mode="wait">
        <motion.div
          key={listKey}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6"
        >
          {articles.map((article, i) => (
            <ArticleCard
              key={article._id}
              article={article}
              index={i}
              t={t as (key: string, fallback?: string) => string}
              onTagClick={onTagClick}
            />
          ))}
        </motion.div>
      </AnimatePresence>

      {pagination && pagination.totalPages > 1 && (
        <div className="mt-12 sm:mt-16 flex items-center justify-center gap-2 sm:gap-3">
          <button
            onClick={() => onPageChange(Math.max(1, page - 1))}
            disabled={page === 1}
            className="px-3 sm:px-4 py-2 rounded-lg border border-neutral-200 text-sm font-medium disabled:opacity-50 hover:bg-neutral-50 transition-colors"
          >
            {t('pagination.prev', 'Previous')}
          </button>
          <span className="text-xs sm:text-sm text-slate-600">
            {t('pagination.page', 'Page {{page}} of {{total}}', { page, total: pagination.totalPages })}
          </span>
          <button
            onClick={() => onPageChange(Math.min(pagination.totalPages, page + 1))}
            disabled={page === pagination.totalPages}
            className="px-3 sm:px-4 py-2 rounded-lg border border-neutral-200 text-sm font-medium disabled:opacity-50 hover:bg-neutral-50 transition-colors"
          >
            {t('pagination.next', 'Next')}
          </button>
        </div>
      )}
    </>
  );
};

export default ArticleResults;
