import React from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import type { ArticleListItem } from '@/src/features/blog';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { SoftIcon } from '@/src/shared/illustrations';
import ArticleMiniCard from './ArticleMiniCard';

/** The articles tab: placeholders, an empty note, or the latest six with "view all". */
const ArticlesTab: React.FC<{ articles: ArticleListItem[]; isLoading: boolean }> = ({ articles, isLoading: articlesLoading }) => {
  const { t } = useTranslation('home');
  const handleArticleNavigate = (slug: string) => navigate(paths.blogArticle(slug));
  const handleViewAllArticles = () => navigate(paths.blog());
  return (
    <motion.div key="articles-tab" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
        {articlesLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-64 bg-neutral-100 rounded-2xl animate-pulse" />
            ))}
          </div>
        ) : articles.length === 0 ? (
          <div className="text-center py-12 text-slate-400">
            <SoftIcon name="clipboard" className="w-12 h-12 mx-auto mb-3 opacity-70" />
            <p className="text-sm font-medium">{t('home:ui.newsSection.noArticlesPublishedYet', 'No articles published yet')}</p>
            <p className="text-xs text-slate-300 mt-1">{t('home:ui.newsSection.checkBackSoonForExpert', 'Check back soon for expert insights')}</p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
              {articles.map((article, i) => (
                <ArticleMiniCard
                  key={article._id}
                  article={article}
                  index={i}
                  onNavigate={handleArticleNavigate}
                />
              ))}
            </div>
            <div className="mt-8 text-center">
              <button
                onClick={handleViewAllArticles}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-medium hover:bg-slate-700 transition-colors"
              >
                {t('home:ui.newsSection.viewAllArticles', 'View all articles')}
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </button>
            </div>
          </>
        )}
    </motion.div>
  );
};

export default ArticlesTab;
