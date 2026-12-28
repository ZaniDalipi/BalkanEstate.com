import React from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/src/lib/utils';
import type { PanoramaState } from '../hooks/usePanorama';

const DARK_SHIMMER = 'animate-shimmer bg-gradient-to-r from-slate-800 via-slate-700/70 to-slate-800 bg-[length:200%_100%] motion-reduce:animate-none';

interface TourStatusProps {
  state: PanoramaState;
  /** A room is on screen already, so only the next one is on its way. */
  seen: boolean;
  room: string;
  onRetry: () => void;
}

/** What is going on while there is no (new) room to look at: loading, or why it can't be shown. */
export const TourStatus: React.FC<TourStatusProps> = ({ state, seen, room, onRetry }) => {
  const { t } = useTranslation('virtualTour');
  if (state === 'loading') {
    return (
      <>
        {!seen && <div aria-hidden="true" className={cn('pointer-events-none absolute inset-0', DARK_SHIMMER)} />}
        <p role="status" className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-slate-950/75 px-5 py-2.5 text-center text-sm font-medium text-white">
          {seen ? t('viewer.loadingRoom', { room, defaultValue: 'Going to: {{room}}…' }) : t('viewer.loading', 'Loading the 360° tour…')}
        </p>
      </>
    );
  }
  if (state !== 'failed') return null;
  return (
    <div role="alert" className="absolute left-1/2 top-1/2 w-[min(22rem,calc(100%-2rem))] -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-white p-5 text-center shadow-xl">
      <p className="text-sm text-slate-700">{t('viewer.failed', { room, defaultValue: 'The 360° picture of “{{room}}” could not be loaded. Try again, or go to another room.' })}</p>
      <button type="button" onClick={onRetry} className="mt-3 min-h-[44px] rounded-xl bg-primary px-5 text-sm font-semibold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2">
        {t('viewer.retry', 'Try again')}
      </button>
    </div>
  );
};
