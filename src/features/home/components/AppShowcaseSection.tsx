import React, { useState, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import { ContainerScroll } from '@/src/components/ui/ContainerScroll';
import { useHowItWorksContent, HowItWorksContent } from '../hooks/useHowItWorksContent';
import { getProperties } from '@/src/features/properties/api/propertyApi';
import { extractYouTubeId } from '@/src/shared/utils/validation';
import { SoftIcon, type SoftIconName } from '@/src/shared/illustrations';
import { BrandWordmark } from '@/src/shared/components/brand/BrandWordmark';
import { ShowcaseFeatureTile } from './showcase/ShowcaseFeatureTile';
import { ShowcaseSteps } from './showcase/ShowcaseSteps';
import { PhoneAppScreen } from './showcase/PhoneAppScreen';
import type { Property } from '@/types';
import type { ShowcaseTone } from './showcase/showcaseTones';

interface AppShowcaseSectionProps {
  onNavigate: (path: string) => void;
  /** Opens a listing tapped on the showcase phone. */
  onPropertyClick: (property: Property) => void;
}

/* ─── Route config for each static feature ─── */
const STATIC_FEATURES = [
  {
    titleKey: 'showcase.feature_aiSearch_title',
    descKey: 'showcase.feature_aiSearch_desc',
    tone: 'blue' as ShowcaseTone,
    route: { view: 'search', path: '/search' },
    icon: 'sparkles' as SoftIconName,
  },
  {
    titleKey: 'showcase.feature_3dMap_title',
    descKey: 'showcase.feature_3dMap_desc',
    tone: 'emerald' as ShowcaseTone,
    route: { view: 'search', path: '/search?view=map' },
    icon: 'mapGrid' as SoftIconName,
  },
  {
    titleKey: 'showcase.feature_messaging_title',
    descKey: 'showcase.feature_messaging_desc',
    tone: 'violet' as ShowcaseTone,
    route: { view: 'messages', path: '/messages' },
    icon: 'chat' as SoftIconName,
  },
  {
    titleKey: 'showcase.feature_valuation_title',
    descKey: 'showcase.feature_valuation_desc',
    tone: 'amber' as ShowcaseTone,
    route: { view: 'search', path: '/search' },
    icon: 'chart' as SoftIconName,
  },
  {
    titleKey: 'showcase.feature_calculators_title',
    descKey: 'showcase.feature_calculators_desc',
    tone: 'rose' as ShowcaseTone,
    route: { view: 'how-it-works', path: '/how-it-works' },
    icon: 'calculator' as SoftIconName,
  },
  {
    titleKey: 'showcase.feature_promotions_title',
    descKey: 'showcase.feature_promotions_desc',
    tone: 'indigo' as ShowcaseTone,
    route: { view: 'create-listing', path: '/create-listing' },
    icon: 'star' as SoftIconName,
  },
  {
    titleKey: 'showcase.feature_languages_title',
    descKey: 'showcase.feature_languages_desc',
    tone: 'sky' as ShowcaseTone,
    route: { view: 'settings', path: '/settings' },
    icon: 'globe' as SoftIconName,
  },
  {
    titleKey: 'showcase.feature_profiles_title',
    descKey: 'showcase.feature_profiles_desc',
    tone: 'teal' as ShowcaseTone,
    route: { view: 'agents', path: '/agents' },
    icon: 'users' as SoftIconName,
  },
];

/* ─── Subsection tabs ─── */
const TABS = [
  { id: 'all', labelKey: 'all' },
  { id: 'getting-started', labelKey: 'gettingStarted' },
  { id: 'premium-features', labelKey: 'premiumFeatures' },
  { id: 'buyers', labelKey: 'forBuyers' },
  { id: 'sellers', labelKey: 'forSellers' },
  { id: 'agents', labelKey: 'forAgents' },
  { id: 'agencies', labelKey: 'forAgencies' },
] as const;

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
        <div className="w-10 h-10 rounded-full bg-white/90 flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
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
        whileHover={{ scale: 1.1, rotate: 5 }}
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
        whileHover={{ scale: 1.1, rotate: 5 }}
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
const ContentCard: React.FC<{ item: HowItWorksContent; onClick: () => void }> = ({ item, onClick }) => {
  switch (item.contentType) {
    case 'video': return <VideoCard item={item} onClick={onClick} />;
    case 'guide': return <GuideCard item={item} onClick={onClick} />;
    case 'faq': return <FAQCard item={item} onClick={onClick} />;
    case 'feature': return <GuideCard item={item} onClick={onClick} />;
    default: return <VideoCard item={item} onClick={onClick} />;
  }
};

const AppShowcaseSection: React.FC<AppShowcaseSectionProps> = ({ onNavigate, onPropertyClick }) => {
  const { t } = useTranslation(['home', 'howItWorks']);
  const { content, isLoading } = useHowItWorksContent();
  const [activeTab, setActiveTab] = useState<string>('all');

  // Reuse same query key as HomePage's featured properties to avoid duplicate requests
  const { data: phoneProperties = [], isLoading: phoneLoading } = useQuery({
    queryKey: ['featuredProperties'],
    queryFn: async () => {
      const props = await getProperties({ sortBy: 'newest' } as any, { limit: 11 });
      return props.filter(p => p.status === 'active').slice(0, 11);
    },
    staleTime: 5 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
    retry: 2,
  });


  const hasCMSContent = content.length > 0;

  const filteredContent = activeTab === 'all'
    ? content
    : content.filter((item) => item.subsection === activeTab);

  const handleFeatureClick = useCallback((route: { view: string; path: string }) => {
    onNavigate(route.path);
  }, [onNavigate]);

  const handleCMSClick = useCallback(() => {
    onNavigate('/how-it-works');
  }, [onNavigate]);

  return (
    <section className="bg-white overflow-hidden">
      <ContainerScroll
        titleComponent={
          <div className="mb-16">
            <motion.span
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 mb-4"
            >
              {t('home:showcase.badge')}
            </motion.span>
            <motion.h2
              initial={{ opacity: 0, y: 15 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.1 }}
              className="text-2xl sm:text-4xl lg:text-5xl font-bold text-slate-900 leading-tight"
            >
              {t('home:showcase.title')}{' '}
              <span className="bg-gradient-to-r from-blue-600 to-cyan-500 bg-clip-text text-transparent">
                {t('home:showcase.titleHighlight')}
              </span>
            </motion.h2>
            <motion.p
              initial={{ opacity: 0, y: 15 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.2 }}
              className="mt-3 text-sm sm:text-base text-slate-500 max-w-2xl mx-auto"
            >
              {t('home:showcase.subtitle')}
            </motion.p>
          </div>
        }
        phoneContent={
          <PhoneAppScreen
            properties={phoneProperties}
            isLoading={phoneLoading}
            onOpenProperty={onPropertyClick}
            onSearch={() => onNavigate('/search')}
          />
        }
      >
        {/* Simulated app UI inside the tablet */}
        <div className="h-full w-full bg-white overflow-y-auto overscroll-contain pb-4">
          {/* App header bar */}
          <div className="sticky top-0 z-10 bg-white/90 backdrop-blur-sm border-b border-neutral-100 px-4 md:px-6 py-3 flex items-center justify-between">
            <BrandWordmark className="text-sm md:text-base" iconClassName="w-6 h-6 md:w-7 md:h-7" />
            <motion.button
              whileHover={{ x: 3 }}
              onClick={() => onNavigate('/how-it-works')}
              className="text-[10px] md:text-xs text-slate-600 font-medium hover:text-slate-800 transition-colors"
            >
              {t('home:showcase.viewFullGuide', 'View Full Guide')} &rarr;
            </motion.button>
          </div>

          <div className="p-4 md:p-6">
            {/* Tab filters for CMS content */}
            {hasCMSContent && (
              <div className="flex gap-1.5 mb-4 overflow-x-auto pb-1 scrollbar-hide">
                {TABS.map((tab) => {
                  const tabContent = tab.id === 'all' ? content : content.filter((c) => c.subsection === tab.id);
                  if (tab.id !== 'all' && tabContent.length === 0) return null;
                  return (
                    <motion.button
                      key={tab.id}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => setActiveTab(tab.id)}
                      className={`px-3 py-1.5 rounded-lg text-[10px] md:text-xs font-medium whitespace-nowrap transition-colors ${
                        activeTab === tab.id
                          ? 'bg-slate-800 text-white'
                          : 'bg-neutral-100 text-slate-600 hover:bg-neutral-200'
                      }`}
                    >
                      {tab.id === 'all' ? t('home:showcase.tabAll', 'All') : t(`howItWorks:tabs.${tab.labelKey}`, tab.labelKey)}
                    </motion.button>
                  );
                })}
              </div>
            )}

            {/* CMS Content grid */}
            {hasCMSContent && (
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeTab}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.2 }}
                  className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3"
                >
                  {filteredContent.map((item) => (
                    <ContentCard key={item._id} item={item} onClick={handleCMSClick} />
                  ))}
                </motion.div>
              </AnimatePresence>
            )}

            {/* Loading skeleton */}
            {isLoading && (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="rounded-xl border border-neutral-100 overflow-hidden animate-pulse">
                    <div className="aspect-video bg-neutral-100" />
                    <div className="p-3 space-y-2">
                      <div className="h-3 bg-neutral-100 rounded w-3/4" />
                      <div className="h-2 bg-neutral-100 rounded w-full" />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Static features grid (always shown as a base) */}
            <div className={hasCMSContent ? 'mt-5 pt-5 border-t border-neutral-100' : ''}>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-xs md:text-sm font-semibold text-slate-800">
                  {hasCMSContent ? t('home:showcase.platformFeatures', 'Platform Features') : t('home:showcase.badge')}
                </h3>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2 md:gap-3">
                {STATIC_FEATURES.map((feature) => (
                  <ShowcaseFeatureTile
                    key={feature.titleKey}
                    icon={feature.icon}
                    tone={feature.tone}
                    title={t(`home:${feature.titleKey}`)}
                    description={t(`home:${feature.descKey}`)}
                    onOpen={() => handleFeatureClick(feature.route)}
                  />
                ))}
              </div>
            </div>

            {/* How it works steps */}
            <div className="mt-5 pt-5 border-t border-neutral-100">
              <h3 className="text-xs md:text-sm font-semibold text-slate-800 mb-3">{t('home:howItWorks.title')}</h3>
              <ShowcaseSteps />
            </div>

            {/* CTA inside tablet */}
            <div className="mt-5 pt-4 border-t border-neutral-100">
              <div className="flex items-center justify-center gap-2">
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => onNavigate('/how-it-works')}
                  className="px-4 py-2 rounded-lg bg-slate-800 text-white text-[10px] md:text-xs font-semibold hover:bg-slate-900 transition-colors"
                >
                  {t('home:showcase.exploreGuide', 'Explore Full Guide')}
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => onNavigate('/search')}
                  className="px-4 py-2 rounded-lg border border-neutral-200 text-slate-700 text-[10px] md:text-xs font-semibold hover:bg-neutral-50 transition-colors"
                >
                  {t('home:showcase.browseProperties', 'Browse Properties')}
                </motion.button>
              </div>
            </div>
          </div>
        </div>
      </ContainerScroll>
    </section>
  );
};

export default AppShowcaseSection;
