import React from 'react';
import { useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { AdSlot } from '@/src/features/promo';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { BLOG_PAGE_SIZE } from '../../domain/articleQuery';
import { useArticles } from '../hooks/useArticles';
import { useArticleFacets } from '../hooks/useArticleFacets';
import { useBlogFilters } from '../hooks/useBlogFilters';
import BlogHero from '../components/BlogHero';
import ActiveFiltersBar from '../components/ActiveFiltersBar';
import ArticleResults from '../components/ArticleResults';
import BlogFilters from '../components/BlogFilters';
import ArticlePage from './ArticlePage';

/** `/blog` (the list) and `/blog/:slug` (one article). */
const BlogPage: React.FC = () => {
  const filters = useBlogFilters();
  // An article is the URL's: /blog/:slug
  const slug = useParams().slug ?? null;

  // All hooks run before the early return below.
  const { articles, pagination, isLoading, error } = useArticles({
    category: filters.category,
    country: filters.country,
    tag: filters.tag,
    search: filters.debouncedSearch || undefined,
    page: filters.page,
    limit: BLOG_PAGE_SIZE,
  });
  const { categories, countries } = useArticleFacets();

  if (slug) {
    return (
      <ArticlePage
        slug={slug}
        onTagClick={tag => {
          window.scrollTo({ top: 0, behavior: 'smooth' });
          filters.setTag(tag);
          navigate(paths.blog());
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-white">
      <BlogHero searchQuery={filters.searchQuery} onSearchChange={filters.setSearchQuery} />

      {/* Ad — horizontal leaderboard below the hero */}
      <AdSlot page="blog" placement="in-content" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 my-6" showPlaceholder />

      {filters.hasActiveFilters && (
        <ActiveFiltersBar
          searchQuery={filters.searchQuery}
          category={filters.category}
          country={filters.country}
          tag={filters.tag}
          onClearSearch={filters.clearSearch}
          onClearCategory={() => filters.setCategory(undefined)}
          onClearCountry={() => filters.setCountry(undefined)}
          onClearTag={() => filters.setTag(undefined)}
          onClearAll={filters.clearAll}
        />
      )}

      <section className="py-12 sm:py-16 md:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 md:gap-8">
            <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="lg:col-span-1">
              <div className="sticky top-24 bg-slate-50 p-4 sm:p-6 rounded-xl border border-neutral-200">
                <BlogFilters
                  categories={categories}
                  countries={countries}
                  selectedCategory={filters.category}
                  selectedCountry={filters.country}
                  selectedTag={filters.tag}
                  onCategoryChange={filters.setCategory}
                  onCountryChange={filters.setCountry}
                  onTagChange={filters.setTag}
                />
              </div>
            </motion.div>

            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="lg:col-span-3">
              <ArticleResults
                articles={articles}
                pagination={pagination}
                isLoading={isLoading}
                error={error}
                page={filters.page}
                listKey={`articles-${filters.category}-${filters.country}-${filters.tag}-${filters.searchQuery}-${filters.page}`}
                onPageChange={filters.setPage}
                onTagClick={filters.setTag}
              />
            </motion.div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default BlogPage;
