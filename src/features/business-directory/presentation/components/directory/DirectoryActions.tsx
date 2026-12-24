import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { ArrowPathIcon, MapIcon, PlusIcon } from '@/src/shared/icons';

interface DirectoryActionsProps {
  view: 'grid' | 'map';
  onView: (view: 'grid' | 'map') => void;
  /** Opens a random listing; absent when there is nothing to choose from. False when it could not. */
  onSurprise?: () => boolean;
  onCreate: () => void;
  listButtonRef: React.Ref<HTMLButtonElement>;
}

/** Map or grid, "surprise me", and "list your business". */
const DirectoryActions: React.FC<DirectoryActionsProps> = ({ view, onView, onSurprise, onCreate, listButtonRef }) => {
  const { t } = useTranslation('businessDirectory');
  const [surpriseAnim, setSurpriseAnim] = useState(false);
  const surprise = () => setSurpriseAnim(onSurprise?.() ?? false);

  return (
    <div className="flex flex-wrap items-center gap-2">
      {/* Map / Grid toggle */}
      <motion.button
        type="button"
        onClick={() => onView(view === 'grid' ? 'map' : 'grid')}
        className={`flex min-h-[40px] flex-shrink-0 items-center gap-2 rounded-full px-3 py-2 text-xs font-semibold sm:px-4 sm:py-2.5 sm:text-sm ${
          view === 'map'
            ? 'bg-primary text-white'
            : 'bg-white border border-neutral-200 text-neutral-700 hover:bg-neutral-50'
        }`}
        whileTap={{ scale: 0.97 }}
      >
        {view === 'map' ? (
          <>
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6A2.25 2.25 0 0 1 6 3.75h2.25A2.25 2.25 0 0 1 10.5 6v2.25a2.25 2.25 0 0 1-2.25 2.25H6a2.25 2.25 0 0 1-2.25-2.25V6ZM3.75 15.75A2.25 2.25 0 0 1 6 13.5h2.25a2.25 2.25 0 0 1 2.25 2.25V18a2.25 2.25 0 0 1-2.25 2.25H6A2.25 2.25 0 0 1 3.75 18v-2.25ZM13.5 6a2.25 2.25 0 0 1 2.25-2.25H18A2.25 2.25 0 0 1 20.25 6v2.25A2.25 2.25 0 0 1 18 10.5h-2.25a2.25 2.25 0 0 1-2.25-2.25V6ZM13.5 15.75a2.25 2.25 0 0 1 2.25-2.25H18a2.25 2.25 0 0 1 2.25 2.25V18A2.25 2.25 0 0 1 18 20.25h-2.25A2.25 2.25 0 0 1 13.5 18v-2.25Z" />
            </svg>
            {t('viewMode.grid', 'Grid')}
          </>
        ) : (
          <>
            <MapIcon className="w-4 h-4" />
            {t('viewMode.map', 'Map')}
          </>
        )}
      </motion.button>

      {/* Surprise Me button - requires auth */}
      {onSurprise && (
        <motion.button
          type="button"
          onClick={() => surprise()}
          disabled={surpriseAnim}
          className="bg-primary hover:bg-primary-dark text-white flex min-h-[40px] flex-shrink-0 items-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold disabled:opacity-70 sm:gap-2 sm:px-4 sm:py-2.5 sm:text-sm"
          whileTap={{ scale: 0.97 }}
        >
          <motion.span
            animate={surpriseAnim ? { rotate: 360 } : {}}
            transition={surpriseAnim ? { duration: 0.6, repeat: Infinity, ease: 'linear' } : {}}
          >
            <ArrowPathIcon className="w-4 h-4" />
          </motion.span>
          {surpriseAnim ? t('surpriseMe.loading') : t('surpriseMe.button')}
        </motion.button>
      )}

      {/* List Your Business - requires auth */}
      <motion.button
        ref={listButtonRef}
        type="button"
        onClick={onCreate}
        className="bg-primary hover:bg-primary-dark text-white flex min-h-[40px] flex-shrink-0 items-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold sm:gap-2 sm:px-5 sm:py-2.5 sm:text-sm"
        whileTap={{ scale: 0.97 }}
      >
        <PlusIcon className="w-4 h-4" />
        {t('cta.listBusiness')}
      </motion.button>
    </div>
  );
};

export default DirectoryActions;
