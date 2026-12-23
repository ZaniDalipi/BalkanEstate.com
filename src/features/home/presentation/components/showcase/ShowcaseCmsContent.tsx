import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import type { HowItWorksContent } from '../../hooks/useHowItWorksContent';
import { ContentCard } from './ShowcaseContentCards';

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

/**
 * The guide's own videos, guides and FAQs inside the tablet: subsection tabs
 * (only those with content), the grid for the chosen one, and placeholders
 * while it loads. Every card opens the full guide.
 */
export const ShowcaseCmsContent: React.FC<{ content: HowItWorksContent[]; isLoading: boolean; onOpenGuide: () => void }> = ({ content, isLoading, onOpenGuide }) => {
  const { t } = useTranslation(['home', 'howItWorks']);
  const [activeTab, setActiveTab] = useState<string>('all');
  const hasCMSContent = content.length > 0;
  const filteredContent = activeTab === 'all' ? content : content.filter((item) => item.subsection === activeTab);

  return (
    <>
    {/* Tab filters for CMS content */}
    {hasCMSContent && (
      <div className="flex gap-1.5 mb-4 overflow-x-auto pb-1 scrollbar-hide">
        {TABS.map((tab) => {
          const tabContent = tab.id === 'all' ? content : content.filter((c) => c.subsection === tab.id);
          if (tab.id !== 'all' && tabContent.length === 0) return null;
          return (
            <motion.button
              key={tab.id}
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
            <ContentCard key={item._id} item={item} onClick={onOpenGuide} />
          ))}
        </motion.div>
      </AnimatePresence>
    )}

    {/* Loading skeleton */}
    {isLoading && (
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="rounded-xl border border-neutral-100 overflow-hidden ">
            <div className="aspect-video bg-neutral-100" />
            <div className="p-3 space-y-2">
              <div className="h-3 bg-neutral-100 rounded w-3/4" />
              <div className="h-2 bg-neutral-100 rounded w-full" />
            </div>
          </div>
        ))}
      </div>
    )}
    </>
  );
};
