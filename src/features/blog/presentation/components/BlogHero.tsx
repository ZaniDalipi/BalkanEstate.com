import React from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';

interface BlogHeroProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
}

/** Title, subtitle and the search box of the blog list. */
const BlogHero: React.FC<BlogHeroProps> = ({ searchQuery, onSearchChange }) => {
  const { t } = useTranslation('blog');
  return (
    <section className="py-12 sm:py-16 md:py-24 landscape:py-8 bg-gradient-to-br from-slate-900 to-slate-800 text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center"
        >
          <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold mb-4 sm:mb-6 landscape:text-3xl">
            {t('title', 'Balkan Real Estate Blog')}
          </h1>
          <p className="text-base sm:text-lg text-slate-300 max-w-2xl mx-auto mb-8">
            {t('subtitle', 'Expert insights, market analysis, and guides for property buyers, investors, and sellers across the Balkans')}
          </p>

          <div className="max-w-xl mx-auto relative">
            <svg className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              type="search"
              value={searchQuery}
              onChange={e => onSearchChange(e.target.value)}
              placeholder={t('searchPlaceholder', 'Search articles…')}
              className="w-full pl-12 pr-4 py-3 rounded-2xl bg-white/10 border border-white/20 text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-white/30 backdrop-blur-sm"
            />
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export default BlogHero;
