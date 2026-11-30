import React from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/src/lib/utils';

/** The dark stage's shimmer (the app's `animate-shimmer`, in the stage's own colours). */
export const DARK_SHIMMER = 'animate-shimmer bg-gradient-to-r from-slate-800 via-slate-700/70 to-slate-800 bg-[length:200%_100%] motion-reduce:animate-none';

/**
 * The explorer while a picture is on its way (the first one, or a building's
 * or floor's after drilling in): the dark stage shimmering, a faint outline
 * of buildings where the picture will be, and "Loading the picture…".
 */
export const StagePlaceholder: React.FC<{ className?: string }> = ({ className }) => {
  const { t } = useTranslation('developments');
  return (
    <div role="status" aria-busy="true" className={cn('relative w-full overflow-hidden', DARK_SHIMMER, className)}>
      <svg viewBox="0 0 160 90" preserveAspectRatio="xMidYMax meet" className="absolute inset-x-[12%] bottom-0 h-3/4 w-[76%] text-white/[0.06]" aria-hidden="true">
        <path fill="currentColor" d="M8 90V44h22v46zM36 90V22h30v68zM72 90V34h24v56zM102 90V12h28v78zM136 90V40h18v50z" />
      </svg>
      <span className="thumb-glass thumb-glass--clear absolute left-1/2 top-1/2 inline-flex -translate-x-1/2 -translate-y-1/2 items-center gap-2 rounded-full px-4 py-2 text-sm font-medium text-white">
        <span className="h-2 w-2 animate-pulse rounded-full bg-sky-300 motion-reduce:animate-none" aria-hidden="true" />
        {t('explorer.loadingPicture', 'Loading the picture…')}
      </span>
    </div>
  );
};
