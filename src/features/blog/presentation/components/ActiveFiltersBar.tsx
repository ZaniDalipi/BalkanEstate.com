import React from 'react';
import { useTranslation } from 'react-i18next';
import type { ArticleCategory } from '../../domain/article';

interface ActiveFiltersBarProps {
  searchQuery: string;
  category?: ArticleCategory;
  country?: string;
  tag?: string;
  onClearSearch: () => void;
  onClearCategory: () => void;
  onClearCountry: () => void;
  onClearTag: () => void;
  onClearAll: () => void;
}

/** The chosen filters as removable chips, plus "Clear all". */
const ActiveFiltersBar: React.FC<ActiveFiltersBarProps> = ({
  searchQuery, category, country, tag, onClearSearch, onClearCategory, onClearCountry, onClearTag, onClearAll,
}) => {
  const { t } = useTranslation('blog');
  return (
    <div className="bg-slate-50 border-b border-neutral-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center gap-2">
        <span className="text-xs text-slate-500 font-medium">{t('blog:ui.blogPage.activeFilters', 'Active filters:')}</span>
        {searchQuery && <FilterChip label={`"${searchQuery}"`} onRemove={onClearSearch} />}
        {category && <FilterChip label={t(`category_${category}`, category)} onRemove={onClearCategory} />}
        {country && <FilterChip label={country} onRemove={onClearCountry} />}
        {tag && <FilterChip label={`#${tag}`} onRemove={onClearTag} />}
        <button
          onClick={onClearAll}
          className="text-xs text-slate-400 hover:text-slate-700 underline ml-1"
        >
          {t('blog:ui.blogPage.clearAll', 'Clear all')}
        </button>
      </div>
    </div>
  );
};

const FilterChip: React.FC<{ label: string; onRemove: () => void }> = ({ label, onRemove }) => (
  <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-900 text-white text-xs rounded-full">
    {label}
    <button onClick={onRemove} className="hover:text-red-300 transition-colors">×</button>
  </span>
);

export default ActiveFiltersBar;
