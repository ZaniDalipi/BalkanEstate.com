import React from 'react';
import { motion } from 'framer-motion';
import { optimizeImageUrl } from '@/src/infrastructure/media/mediaConfig';
import { SoftIcon } from '@/src/shared/illustrations';
import type { NewsItem } from '../../hooks/useRealEstateNews';
import { CATEGORY_COLORS, COUNTRY_FLAGS } from './newsStyles';

/** A market story, opening at its source in a new tab. */
const NewsCard: React.FC<{ item: NewsItem; index: number; t: (key: string, fallback?: string) => string }> = ({ item, index, t }) => {
  const formattedDate = new Date(item.date).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <motion.a
      href={item.sourceUrl}
      target="_blank"
      rel="noopener noreferrer"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ delay: index * 0.05, type: 'spring', stiffness: 300, damping: 30 }}
      whileHover={{ y: -4 }}
      className="group block rounded-2xl overflow-hidden border border-neutral-200 bg-white hover:shadow-md transition-shadow"
    >
      {/* Cover image or gradient fallback */}
      <div className={`h-28 sm:h-36 relative overflow-hidden ${item.coverImageUrl ? '' : `${item.imageGradient}`}`}>
        {item.coverImageUrl ? (
          <img
            // Gallery photos come in stored sizes, article images by our proxy.
            src={optimizeImageUrl(item.coverImageUrl, { width: 480 }) || item.coverImageUrl}
            alt={item.title}
            className="w-full h-full object-cover"
            loading="lazy"
            decoding="async"
            width={400}
            height={144}
          />
        ) : (
          <>
            <div className="absolute inset-0 bg-black/10" />
            <div className="absolute inset-0 opacity-10">
              <svg className="w-full h-full" viewBox="0 0 200 100">
                <defs>
                  <pattern id={`grid-${item.id}`} width="20" height="20" patternUnits="userSpaceOnUse">
                    <path d="M 20 0 L 0 0 0 20" fill="none" stroke="white" strokeWidth="0.5" />
                  </pattern>
                </defs>
                <rect width="200" height="100" fill={`url(#grid-${item.id})`} />
              </svg>
            </div>
          </>
        )}
        {/* Country badge */}
        <div className="absolute top-2 sm:top-3 left-2 sm:left-3 flex items-center gap-1.5 bg-white/90 backdrop-blur-sm rounded-full px-2 sm:px-2.5 py-0.5 sm:py-1">
          {COUNTRY_FLAGS[item.country] && <span className="text-xs">{COUNTRY_FLAGS[item.country]}</span>}
          <span className="text-[10px] sm:text-xs font-semibold text-slate-800">{item.countryCode}</span>
          <span className="text-[9px] sm:text-[10px] text-slate-500 hidden sm:inline">{item.country}</span>
        </div>
        {/* Category tag */}
        <span className={`absolute top-2 sm:top-3 right-2 sm:right-3 px-1.5 sm:px-2 py-0.5 rounded-full text-[8px] sm:text-[9px] font-bold uppercase tracking-wider ${CATEGORY_COLORS[item.category] || 'bg-neutral-100 text-neutral-700'}`}>
          {t(`home:news.category_${item.category}`, item.category)}
        </span>
      </div>

      <div className="p-3 sm:p-4">
        <h3 className="text-xs sm:text-sm font-bold text-slate-900 line-clamp-2 group-hover:text-blue-600 transition-colors leading-snug">
          {item.title}
        </h3>
        <p className="text-[10px] sm:text-xs text-slate-500 mt-1.5 sm:mt-2 line-clamp-2 leading-relaxed">{item.excerpt}</p>

        <div className="flex items-center justify-between mt-2 sm:mt-3 pt-2 sm:pt-3 border-t border-neutral-50">
          <div className="flex items-center gap-1.5">
            <SoftIcon name="megaphone" className="w-4 h-4 sm:w-5 sm:h-5 flex-shrink-0" />
            <span className="text-[9px] sm:text-[10px] text-slate-400">{item.source}</span>
          </div>
          <span className="text-[9px] sm:text-[10px] text-slate-400">{formattedDate}</span>
        </div>

        <span className="inline-flex items-center gap-1 mt-2 text-[10px] sm:text-[11px] text-blue-500 font-medium opacity-0 group-hover:opacity-100 transition-opacity">
          {t('home:news.readOriginal', 'Read Original')} <span>&rarr;</span>
        </span>
      </div>
    </motion.a>
  );
};

export default NewsCard;
