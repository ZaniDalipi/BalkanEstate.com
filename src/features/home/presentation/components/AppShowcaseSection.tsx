import React, { useCallback } from 'react';
import { HomeEyebrow } from './HomeEyebrow';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { ContainerScroll } from '@/src/components/ui/ContainerScroll';
import { useHowItWorksContent } from '../hooks/useHowItWorksContent';
import { BrandWordmark } from '@/src/shared/components/brand/BrandWordmark';
import { ShowcaseFeatureTile } from './showcase/ShowcaseFeatureTile';
import { ShowcaseSteps } from './showcase/ShowcaseSteps';
import { ShowcaseCmsContent } from './showcase/ShowcaseCmsContent';
import { SHOWCASE_FEATURES, type ShowcaseAction } from './showcase/showcaseFeatures';
import { useAppContext } from '@/src/app/providers/AppContext';
import LanguageSwitcher from '@/src/components/LanguageSwitcher';

interface AppShowcaseSectionProps {
  onNavigate: (path: string) => void;
}

const AppShowcaseSection: React.FC<AppShowcaseSectionProps> = ({ onNavigate }) => {
  const { t } = useTranslation(['home', 'howItWorks']);
  const { content, isLoading } = useHowItWorksContent();
  const hasCMSContent = content.length > 0;
  const { updateSearchPageState } = useAppContext();
  // Opens the page that has the feature, set up to show it (AI search open, the map showing).
  const handleFeatureClick = useCallback((action: Extract<ShowcaseAction, { kind: 'page' }>) => {
    if (action.search) updateSearchPageState(action.search);
    onNavigate(action.path);
  }, [onNavigate, updateSearchPageState]);

  const handleCMSClick = useCallback(() => {
    onNavigate('/how-it-works');
  }, [onNavigate]);

  return (
    <section className="bg-white overflow-clip">
      <ContainerScroll
        titleComponent={
          <div className="mb-16">
            <HomeEyebrow>{t('home:showcase.badge')}</HomeEyebrow>
            <motion.h2
              initial={{ opacity: 0, y: 15 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.1 }}
              className="text-2xl sm:text-4xl lg:text-5xl font-bold text-slate-900 leading-tight"
            >
              {t('home:showcase.title')}{' '}
              <span className="text-primary">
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
      >
        {/* Simulated app UI inside the tablet */}
        <div className="tablet-screen h-full w-full bg-white md:rounded-xl overflow-y-auto pb-4">
          {/* App header bar */}
          <div className="sticky top-0 z-10 bg-white border-b border-neutral-100 px-4 md:px-6 py-3 flex items-center justify-between">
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
            <ShowcaseCmsContent content={content} isLoading={isLoading} onOpenGuide={handleCMSClick} />

            {/* Static features grid (always shown as a base) */}
            <div className={hasCMSContent ? 'mt-5 pt-5 border-t border-neutral-100' : ''}>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-xs md:text-sm font-semibold text-slate-800">
                  {hasCMSContent ? t('home:showcase.platformFeatures', 'Platform Features') : t('home:showcase.badge')}
                </h3>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2 md:gap-3">
                {SHOWCASE_FEATURES.map(({ id, icon, tone, action }) => (
                  <ShowcaseFeatureTile
                    key={id}
                    icon={icon}
                    tone={tone}
                    title={t(`home:showcase.feature_${id}_title`)}
                    description={t(`home:showcase.feature_${id}_desc`)}
                    onOpen={action.kind === 'page' ? () => handleFeatureClick(action) : undefined}
                  >
                    {action.kind === 'language' && <LanguageSwitcher variant="compact" />}
                  </ShowcaseFeatureTile>
                ))}
              </div>
            </div>

            {/* How it works steps */}
            <div className="mt-5 pt-5 border-t border-neutral-100">
              <h3 className="text-xs md:text-sm font-semibold text-slate-800 mb-3">{t('home:howItWorks.title')}</h3>
              <ShowcaseSteps onOpen={onNavigate} />
            </div>

            {/* CTA inside tablet */}
            <div className="mt-5 pt-4 border-t border-neutral-100">
              <div className="flex items-center justify-center gap-2">
                <motion.button
                  whileTap={{ scale: 0.97 }}
                  onClick={() => onNavigate('/how-it-works')}
                  className="px-4 py-2 rounded-lg bg-slate-800 text-white text-[10px] md:text-xs font-semibold hover:bg-slate-900 transition-colors"
                >
                  {t('home:showcase.exploreGuide', 'Explore Full Guide')}
                </motion.button>
                <motion.button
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
