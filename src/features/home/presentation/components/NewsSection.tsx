import React, { useState } from 'react';
import { HomeEyebrow } from './HomeEyebrow';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import { useArticles } from '@/src/features/blog';
import MarketNewsTab from './news/MarketNewsTab';
import ArticlesTab from './news/ArticlesTab';

/** Our articles and the region's market news, in two tabs. */
const NewsSection: React.FC = () => {
  const { t } = useTranslation('home');
  const [activeTab, setActiveTab] = useState<'news' | 'articles'>('articles');
  const { articles, isLoading: articlesLoading } = useArticles({ limit: 6 });

  return (
    <section className="py-12 sm:py-16 md:py-24 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-8 sm:mb-10"
        >
          <HomeEyebrow>{t('news.badge', 'Real Estate News')}</HomeEyebrow>
          <h2 className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-bold text-slate-900">
            {t('news.title', 'Latest from the')}{' '}
            <span className="text-primary">
              {t('news.titleHighlight', 'Balkan Market')}
            </span>
          </h2>
          <p className="mt-2 sm:mt-3 text-xs sm:text-sm md:text-base text-slate-500 max-w-2xl mx-auto px-2">
            {t('news.subtitle', 'Property news from across the region, gathered from local and international sources. Open any story to read it in full at the original source.')}
          </p>
        </motion.div>

        {/* Tab switcher */}
        <div className="flex justify-center mb-6 sm:mb-8">
          <div className="inline-flex rounded-xl border border-neutral-200 p-1 bg-neutral-50 gap-1">
            <button
              onClick={() => setActiveTab('articles')}
              className={`px-4 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-all flex items-center gap-1.5 ${
                activeTab === 'articles'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              {t('news.tabArticles', 'Our Articles')}
              {articles.length > 0 && (
                <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-emerald-500 text-white text-[9px] font-bold">
                  {articles.length}
                </span>
              )}
            </button>
            <button
              onClick={() => setActiveTab('news')}
              className={`px-4 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-all ${
                activeTab === 'news'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              {t('news.tabNews', 'Market News')}
            </button>
          </div>
        </div>

        <AnimatePresence mode="wait">
          {activeTab === 'news' ? (
            <MarketNewsTab key="news-tab" />
          ) : (
            <ArticlesTab key="articles-tab" articles={articles} isLoading={articlesLoading} />
          )}
        </AnimatePresence>
      </div>
    </section>
  );
};

export default NewsSection;
