import React from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { PlusIcon, ArrowPathIcon, MapIcon } from '@/constants';

export type DirectoryViewMode = 'grid' | 'map';

interface DirectoryActionsProps {
  viewMode: DirectoryViewMode;
  onToggleView: () => void;
  /** Shown when there is more than one listing to pick from. */
  canSurprise: boolean;
  surprising: boolean;
  onSurprise: () => void;
  onCreate: () => void;
  /** The "List your business" button, watched so the floating one shows when it scrolls away. */
  createButtonRef: (el: HTMLButtonElement | null) => void;
}

const GRID_ICON = 'M3.75 6A2.25 2.25 0 0 1 6 3.75h2.25A2.25 2.25 0 0 1 10.5 6v2.25a2.25 2.25 0 0 1-2.25 2.25H6a2.25 2.25 0 0 1-2.25-2.25V6ZM3.75 15.75A2.25 2.25 0 0 1 6 13.5h2.25a2.25 2.25 0 0 1 2.25 2.25V18a2.25 2.25 0 0 1-2.25 2.25H6A2.25 2.25 0 0 1 3.75 18v-2.25ZM13.5 6a2.25 2.25 0 0 1 2.25-2.25H18A2.25 2.25 0 0 1 20.25 6v2.25A2.25 2.25 0 0 1 18 10.5h-2.25a2.25 2.25 0 0 1-2.25-2.25V6ZM13.5 15.75a2.25 2.25 0 0 1 2.25-2.25H18a2.25 2.25 0 0 1 2.25 2.25V18A2.25 2.25 0 0 1 18 20.25h-2.25A2.25 2.25 0 0 1 13.5 18v-2.25Z';

/** Map/grid switch, "Surprise me" and "List your business". Wraps instead of scrolling: a scroll box would clip the glass shadows. */
const DirectoryActions: React.FC<DirectoryActionsProps> = ({ viewMode, onToggleView, canSurprise, surprising, onSurprise, onCreate, createButtonRef }) => {
  const { t } = useTranslation('businessDirectory');
  return (
    <div className="flex flex-wrap items-center gap-2">
      <motion.button
        type="button"
        onClick={onToggleView}
        className={`flex min-h-[40px] flex-shrink-0 items-center gap-2 rounded-full px-3 py-2 text-xs font-semibold sm:px-4 sm:py-2.5 sm:text-sm ${
          viewMode === 'map' ? 'liquid-tint' : 'liquid-control text-neutral-700'
        }`}
        whileHover={{ scale: 1.03 }}
        whileTap={{ scale: 0.97 }}
      >
        {viewMode === 'map' ? (
          <>
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d={GRID_ICON} />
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

      {canSurprise && (
        <motion.button
          type="button"
          onClick={onSurprise}
          disabled={surprising}
          className="liquid-tint liquid-tint--amber flex min-h-[40px] flex-shrink-0 items-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold disabled:opacity-70 sm:gap-2 sm:px-4 sm:py-2.5 sm:text-sm"
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
        >
          <motion.span
            animate={surprising ? { rotate: 360 } : {}}
            transition={surprising ? { duration: 0.6, repeat: Infinity, ease: 'linear' } : {}}
          >
            <ArrowPathIcon className="w-4 h-4" />
          </motion.span>
          {surprising ? t('surpriseMe.loading') : t('surpriseMe.button')}
        </motion.button>
      )}

      <motion.button
        ref={createButtonRef}
        type="button"
        onClick={onCreate}
        className="liquid-tint flex min-h-[40px] flex-shrink-0 items-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold sm:gap-2 sm:px-5 sm:py-2.5 sm:text-sm"
        whileHover={{ scale: 1.03 }}
        whileTap={{ scale: 0.97 }}
      >
        <PlusIcon className="w-4 h-4" />
        {t('cta.listBusiness')}
      </motion.button>
    </div>
  );
};

export default DirectoryActions;
