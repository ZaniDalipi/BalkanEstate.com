import React, { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useWait } from '@/src/features/auth/waiting/useWait';
import WaitNotice from '@/src/features/auth/waiting/WaitNotice';
import { WAIT_EVENT } from '@/src/shared/api/waitAnnouncement';

/** On any page: something was done too often, and this is how long to wait. */
const TooFastNotice: React.FC = () => {
  const { t } = useTranslation(['common']);
  const reduceMotion = useReducedMotion();
  const { left, total, startFrom, clear } = useWait();

  useEffect(() => {
    const show = (event: Event): void => { if (event instanceof CustomEvent) startFrom(event.detail); };
    window.addEventListener(WAIT_EVENT, show);
    return () => window.removeEventListener(WAIT_EVENT, show);
  }, [startFrom]);

  return (
    <AnimatePresence>
      {left > 0 && (
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: -16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduceMotion ? undefined : { opacity: 0, y: -16 }}
          // Above dialogs and the mobile drawer, like the toast
          className="fixed inset-x-4 z-[1400] mx-auto flex max-w-md items-center gap-1 rounded-2xl bg-amber-50 pr-1 shadow-lg"
          style={{ top: 'calc(env(safe-area-inset-top, 0px) + 1rem)' }}
        >
          <WaitNotice wait={{ left, total }} reason="actions" className="flex-1 border-0" />
          <button type="button" onClick={clear} aria-label={t('common:close', 'Close')} className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl text-2xl leading-none text-amber-900 hover:bg-amber-100">
            <span aria-hidden="true">&times;</span>
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default TooFastNotice;
