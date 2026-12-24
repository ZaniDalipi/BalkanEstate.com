import React from 'react';
import { useTranslation } from 'react-i18next';
import { motion, useReducedMotion } from 'framer-motion';
import { PlusIcon } from '@/src/shared/icons';
import { SoftIcon } from '@/src/shared/illustrations';

export interface DirectoryEmptyProps {
  /** Text or a category is narrowing the list. */
  searching: boolean;
  /** The list could not be loaded. */
  failed: boolean;
  onClear: () => void;
  onRetry: () => void;
  onCreate: () => void;
}

/** Nothing to list: why, and what to do next. */
const DirectoryEmpty: React.FC<DirectoryEmptyProps> = ({ searching, failed, onClear, onRetry, onCreate }) => {
  const { t } = useTranslation(['businessDirectory', 'common', 'agents']);
  const reduceMotion = useReducedMotion();

  return (
    <motion.div
      role={failed ? 'alert' : undefined}
      className="text-center py-16 relative"
      initial={{ opacity: 0, scale: reduceMotion ? 1 : 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
    >
      <div className="relative">
        <SoftIcon name="store" className="block w-20 h-20 mx-auto mb-6" />
        <h3 className="text-xl font-bold text-neutral-800 mb-2">
          {failed ? t('common:errors.genericError', 'An error occurred. Please try again later.') : t('empty.title')}
        </h3>
        {!failed && <p className="text-neutral-500 mb-6 max-w-md mx-auto">{t('empty.description')}</p>}
        {(failed || searching) && (
          <button type="button" onClick={failed ? onRetry : onClear} className="mr-2 min-h-[48px] rounded-full border border-neutral-300 bg-white px-6 py-3 font-semibold text-neutral-700 hover:bg-neutral-50">
            {failed ? t('agents:agencies.tryAgain') : t('agents:filters.clearAllFilters')}
          </button>
        )}
        {/* Be First button - requires auth */}
        <motion.button
          type="button"
          onClick={onCreate}
          className="bg-primary hover:bg-primary-dark text-white inline-flex min-h-[48px] items-center gap-2 rounded-full px-6 py-3 font-semibold"
          whileTap={{ scale: 0.95 }}
        >
          <PlusIcon className="w-4 h-4" />
          {t('cta.beFirst')}
        </motion.button>
      </div>
    </motion.div>
  );
};

export default DirectoryEmpty;
