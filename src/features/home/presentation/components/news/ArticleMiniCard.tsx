import React from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import type { ArticleListItem } from '@/src/features/blog';
import UserAvatar from '@/src/shared/components/avatar/UserAvatar';
import { optimizeImageUrl } from '@/src/infrastructure/media/mediaConfig';
import { SoftIcon } from '@/src/shared/illustrations';
import { ARTICLE_CATEGORY_COLORS, COUNTRY_FLAGS } from './newsStyles';

/** One of our own articles, opening its blog page. */
const ArticleMiniCard: React.FC<{ article: ArticleListItem; index: number; onNavigate: (slug: string) => void }> = ({ article, index, onNavigate }) => {
  const { t } = useTranslation();
  const cat = ARTICLE_CATEGORY_COLORS[article.category] ?? { pill: 'bg-neutral-100 text-neutral-700', gradient: 'bg-slate-500' };
  const flag = article.country ? COUNTRY_FLAGS[article.country] : '';
  const formattedDate = article.publishedAt
    ? new Date(article.publishedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    : '';

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ delay: index * 0.05, type: 'spring', stiffness: 300, damping: 30 }}
      whileHover={{ y: -4 }}
      onClick={() => onNavigate(article.slug)}
      className="group block rounded-2xl overflow-hidden border border-neutral-200 bg-white hover:shadow-md transition-shadow cursor-pointer"
    >
      {/* Cover */}
      <div className={`h-28 sm:h-36 relative overflow-hidden ${article.coverImageUrl ? '' : `${cat.gradient}`}`}>
        {article.coverImageUrl ? (
          <img
            src={optimizeImageUrl(article.coverImageUrl, { width: 480 }) || article.coverImageUrl}
            alt={article.title}
            className="w-full h-full object-cover transition-transform duration-500"
            loading="lazy"
            decoding="async"
            width={400}
            height={144}
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center">
            <SoftIcon name="clipboard" className="w-12 h-12 opacity-80" />
          </div>
        )}
        {flag && article.country && (
          <div className="absolute top-2 sm:top-3 left-2 sm:left-3 flex items-center gap-1.5 bg-white/90 backdrop-blur-sm rounded-full px-2 sm:px-2.5 py-0.5 sm:py-1">
            <span className="text-xs">{flag}</span>
            <span className="text-[9px] sm:text-[10px] text-slate-500 hidden sm:inline">{article.country}</span>
          </div>
        )}
        <span className={`absolute top-2 sm:top-3 right-2 sm:right-3 px-1.5 sm:px-2 py-0.5 rounded-full text-[8px] sm:text-[9px] font-bold uppercase tracking-wider ${cat.pill}`}>
          {article.category}
        </span>
        {article.isFeatured && (
          <span className="absolute bottom-2 left-2 flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-400 text-amber-900 text-[9px] font-bold">
            {t('home:ui.newsSection.featured', '★ Featured')}
          </span>
        )}
      </div>

      <div className="p-3 sm:p-4">
        <h3 className="text-xs sm:text-sm font-bold text-slate-900 line-clamp-2 group-hover:text-blue-600 transition-colors leading-snug">
          {article.title}
        </h3>
        <p className="text-[10px] sm:text-xs text-slate-500 mt-1.5 sm:mt-2 line-clamp-2 leading-relaxed">{article.excerpt}</p>

        <div className="flex items-center justify-between mt-2 sm:mt-3 pt-2 sm:pt-3 border-t border-neutral-50">
          <div className="flex items-center gap-1.5">
            <div className="w-5 h-5 rounded-full overflow-hidden flex-shrink-0 bg-gradient-to-br from-slate-100 to-slate-200">
              <UserAvatar
                src={article.author?.avatarUrl}
                alt={article.author?.name || 'BalkanEstate'}
                gender={article.author?.gender}
                seed={article.author?._id || article.author?.name}
                avatarOptions={article.author?.avatarOptions}
                width={40}
                className="w-full h-full object-cover"
              />
            </div>
            <span className="text-[9px] sm:text-[10px] text-slate-400 truncate max-w-[80px]">{article.author?.name || 'BalkanEstate'}</span>
          </div>
          <div className="flex items-center gap-1 text-[9px] sm:text-[10px] text-slate-400">
            {article.readTime && <span>{article.readTime}{t('home:ui.newsSection.mRead', 'm read')}</span>}
            {article.readTime && formattedDate && <span>·</span>}
            {formattedDate && <span>{formattedDate}</span>}
          </div>
        </div>

        <span className="inline-flex items-center gap-1 mt-2 text-[10px] sm:text-[11px] text-blue-500 font-medium opacity-0 group-hover:opacity-100 transition-opacity">
          {t('home:ui.newsSection.readArticle', 'Read article')} <span>&rarr;</span>
        </span>
      </div>
    </motion.div>
  );
};

export default ArticleMiniCard;
