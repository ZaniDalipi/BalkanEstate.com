import React from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { SoftIcon } from '@/src/shared/illustrations';
import UserAvatar from '@/components/shared/UserAvatar';
import { countryFlag, type ArticleDetail } from '../../../domain/article';
import { articleDateLabel, articleTimeLabel, updatedDateLabel } from '../../../domain/articleDates';
import { categoryStyle } from '../categoryStyles';

interface ArticleHeaderProps {
  article: ArticleDetail;
  onBack: () => void;
  onTagClick?: (tag: string) => void;
  /** The share buttons shown beside the author line. */
  shareBar: React.ReactNode;
}

/** Back link, category/country, title, excerpt, author line and tags. */
const ArticleHeader: React.FC<ArticleHeaderProps> = ({ article, onBack, onTagClick, shareBar }) => {
  const { t } = useTranslation('blog');
  const publishedDate = articleDateLabel(article.publishedAt, 'long');
  const publishedTime = articleTimeLabel(article.publishedAt);
  const updatedDate = updatedDateLabel(article.publishedAt, article.updatedAt);
  const flag = countryFlag(article.country);

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.1 }}
      className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-6"
    >
      {/* Back link */}
      <button
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900 transition-colors mb-6 group"
      >
        <svg className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
        {t('backToBlog', 'Back to Blog')}
      </button>

      {/* Category + country meta */}
      <div className="flex flex-wrap items-center gap-2 mb-4">
        <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide ${categoryStyle(article.category).pill}`}>
          {t(`category_${article.category}`, article.category)}
        </span>
        {article.country && (
          <span className="flex items-center gap-1.5 text-sm text-slate-500">
            {flag && <span>{flag}</span>}
            <span>{article.country}</span>
          </span>
        )}
        {article.isFeatured && (
          <span className="flex items-center gap-1 px-2.5 py-1 bg-amber-100 text-amber-800 rounded-full text-xs font-bold">
            <SoftIcon name="star" className="w-4 h-4" />
            {t('blog:ui.articlePage.featured', 'Featured')}
          </span>
        )}
      </div>

      {/* Title */}
      <h1 className="text-3xl sm:text-4xl md:text-[2.625rem] font-bold text-slate-900 mb-4 leading-tight tracking-tight landscape:text-2xl">
        {article.title}
      </h1>

      {/* Excerpt */}
      <p className="text-lg sm:text-xl text-slate-500 mb-6 leading-relaxed font-light">
        {article.excerpt}
      </p>

      {/* Author + date + read time */}
      <div className="flex flex-wrap items-center justify-between gap-4 py-5 border-t border-b border-neutral-100">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full overflow-hidden flex-shrink-0 shadow-md bg-gradient-to-br from-slate-100 to-slate-200">
            <UserAvatar
              src={article.author?.avatarUrl}
              alt={article.author?.name || ''}
              gender={article.author?.gender}
              seed={article.author?._id || article.author?.name}
              avatarOptions={article.author?.avatarOptions}
              width={80}
              className="w-full h-full object-cover"
            />
          </div>
          <div>
            <p className="font-semibold text-slate-900 text-sm">{article.author?.name || 'BalkanEstate'}</p>
            <div className="flex items-center gap-2 text-xs text-slate-400">
              {publishedDate && (
                <span>{publishedDate}{publishedTime && <span className="text-slate-300 ml-1">· {publishedTime}</span>}</span>
              )}
              {updatedDate && (
                <span>· {t('blog:article.updated', 'Updated')} {updatedDate}</span>
              )}
              {publishedDate && article.readTime && <span>·</span>}
              {article.readTime && (
                <span className="flex items-center gap-1">
                  <SoftIcon name="clock" className="w-4 h-4" />
                  {article.readTime} {t('blog:ui.articlePage.minRead', 'min read')}
                </span>
              )}
              {article.viewCount > 0 && (
                <>
                  <span>·</span>
                  <span className="flex items-center gap-1">
                    <SoftIcon name="eye" className="w-4 h-4" />
                    {article.viewCount.toLocaleString()} {t('blog:ui.articlePage.views', 'views')}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Share buttons — top */}
        {shareBar}
      </div>

      {/* Tags */}
      {article.tags && article.tags.length > 0 && (
        <div className="flex flex-wrap gap-2 pt-5">
          {article.tags.map(tag => (
            <button
              key={tag}
              onClick={() => onTagClick?.(tag)}
              className="px-3 py-1 rounded-full text-sm bg-neutral-100 text-neutral-600 hover:bg-slate-900 hover:text-white transition-all duration-200"
            >
              #{tag}
            </button>
          ))}
        </div>
      )}
    </motion.div>
  );
};

export default ArticleHeader;
