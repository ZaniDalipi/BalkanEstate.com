import React from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { extractYouTubeId } from '@/src/shared/utils/validation';
import { SoftIcon } from '@/src/shared/illustrations';
import type { HowItWorksContent } from '../../hooks/useHowItWorksContent';

/** YouTube's hosted thumbnail for a YouTube link, or null for anything else. */
const youTubeThumbnail = (url: string): string | null => {
  const id = extractYouTubeId(url);
  return id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : null;
};

/* ─── Video card component ─── */
const VideoCard: React.FC<{ item: HowItWorksContent; onClick: () => void }> = ({ item, onClick }) => (
  <motion.div
    whileHover={{ y: -3 }}
    whileTap={{ scale: 0.98 }}
    transition={{ type: 'spring', stiffness: 400, damping: 25 }}
    onClick={onClick}
    className="rounded-xl overflow-hidden border border-neutral-100 bg-white hover:shadow-lg transition-shadow group cursor-pointer"
  >
    <div className="aspect-video relative bg-neutral-100">
      {youTubeThumbnail(item.url) ? (
        // YouTube's own still — a <video> tag can't load a YouTube link.
        <img
          src={youTubeThumbnail(item.url)!}
          alt=""
          loading="lazy"
          decoding="async"
          className="w-full h-full object-cover"
        />
      ) : (
        <video src={item.url} className="w-full h-full object-cover" muted playsInline preload="metadata" />
      )}
      <div className="absolute inset-0 flex items-center justify-center bg-black/20 group-hover:bg-black/30 transition-colors">
        <div className="w-10 h-10 rounded-full bg-white/90 flex items-center justify-center shadow-lg transition-transform">
          <svg className="w-4 h-4 text-slate-800 ml-0.5" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>
        </div>
      </div>
      {item.difficulty && (
        <span className={`absolute top-2 right-2 px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider ${
          item.difficulty === 'easy' ? 'bg-emerald-100 text-emerald-700' :
          item.difficulty === 'medium' ? 'bg-amber-100 text-amber-700' :
          'bg-rose-100 text-rose-700'
        }`}>{item.difficulty}</span>
      )}
    </div>
    <div className="p-3">
      <h4 className="text-xs md:text-sm font-semibold text-slate-800 line-clamp-1">{item.title}</h4>
      {item.description && <p className="text-[10px] md:text-xs text-slate-500 mt-0.5 line-clamp-2">{item.description}</p>}
      {item.estimatedTime && (
        <span className="inline-flex items-center gap-1 mt-1.5 text-[9px] md:text-[10px] text-slate-400">
          <SoftIcon name="clock" className="w-4 h-4" />
          {item.estimatedTime}
        </span>
      )}
    </div>
  </motion.div>
);

/* ─── Guide card component ─── */
const GuideCard: React.FC<{ item: HowItWorksContent; onClick: () => void }> = ({ item, onClick }) => {
  const { t } = useTranslation();
  return (
  <motion.div
    whileHover={{ y: -3 }}
    whileTap={{ scale: 0.98 }}
    transition={{ type: 'spring', stiffness: 400, damping: 25 }}
    onClick={onClick}
    className="rounded-xl border border-neutral-100 bg-white hover:shadow-lg transition-shadow p-3 md:p-4 cursor-pointer"
  >
    <div className="flex items-start gap-3">
      <motion.div
        className="w-8 h-8 flex items-center justify-center flex-shrink-0"
      >
        <SoftIcon name="clipboard" className="w-8 h-8" />
      </motion.div>
      <div className="min-w-0">
        <h4 className="text-xs md:text-sm font-semibold text-slate-800 line-clamp-1">{item.title}</h4>
        {item.description && <p className="text-[10px] md:text-xs text-slate-500 mt-0.5 line-clamp-2">{item.description}</p>}
        {item.steps && item.steps.length > 0 && (
          <span className="text-[9px] md:text-[10px] text-slate-600 font-medium mt-1 inline-block">{item.steps.length} {t('home:ui.appShowcaseSection.steps', 'steps')}</span>
        )}
      </div>
    </div>
  </motion.div>
);
};

/* ─── FAQ card component ─── */
const FAQCard: React.FC<{ item: HowItWorksContent; onClick: () => void }> = ({ item, onClick }) => {
  const { t } = useTranslation();
  return (
  <motion.div
    whileHover={{ y: -3 }}
    whileTap={{ scale: 0.98 }}
    transition={{ type: 'spring', stiffness: 400, damping: 25 }}
    onClick={onClick}
    className="rounded-xl border border-neutral-100 bg-white hover:shadow-lg transition-shadow p-3 md:p-4 cursor-pointer"
  >
    <div className="flex items-start gap-3">
      <motion.div
        className="w-8 h-8 flex items-center justify-center flex-shrink-0"
      >
        <SoftIcon name="info" className="w-8 h-8" />
      </motion.div>
      <div className="min-w-0">
        <h4 className="text-xs md:text-sm font-semibold text-slate-800 line-clamp-1">{item.title}</h4>
        {item.faqs && item.faqs.length > 0 && (
          <p className="text-[10px] md:text-xs text-slate-500 mt-0.5">{item.faqs.length} {t('home:ui.appShowcaseSection.questionsAnswered', 'questions answered')}</p>
        )}
      </div>
    </div>
  </motion.div>
);
};

/* ─── Content card router ─── */
export const ContentCard: React.FC<{ item: HowItWorksContent; onClick: () => void }> = ({ item, onClick }) => {
  switch (item.contentType) {
    case 'video': return <VideoCard item={item} onClick={onClick} />;
    case 'guide': return <GuideCard item={item} onClick={onClick} />;
    case 'faq': return <FAQCard item={item} onClick={onClick} />;
    case 'feature': return <GuideCard item={item} onClick={onClick} />;
    default: return <VideoCard item={item} onClick={onClick} />;
  }
};
