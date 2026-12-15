import React from 'react';
import { useTranslation } from 'react-i18next';
import { Check } from 'lucide-react';
import { cn } from '@/src/lib/utils';
import { DEVELOPMENT_CONSTRUCTION_STATUSES, type DevelopmentConstructionStatus } from '../../../../domain/types';
import { constructionStage } from '../../../../domain/residenceStory';

/** The road from plans to keys, with the residence's current stage marked. */
export const ConstructionProgress: React.FC<{ status: DevelopmentConstructionStatus }> = ({ status }) => {
  const { t } = useTranslation('developments');
  const current = constructionStage(status);
  const pct = (current / (DEVELOPMENT_CONSTRUCTION_STATUSES.length - 1)) * 100;

  return (
    <div className="rounded-3xl bg-slate-950 p-6 text-white sm:p-8">
      <h3 className="text-xs font-semibold uppercase tracking-[0.2em] text-sky-200">{t('story.progress.title', 'Construction progress')}</h3>
      <p className="mt-3 font-display text-3xl font-medium">{t(`construction.${status}`)}</p>
      <div className="mt-6 h-1 overflow-hidden rounded-full bg-white/10" aria-hidden="true">
        <div className="h-full rounded-full bg-gradient-to-r from-sky-400 to-emerald-400" style={{ width: `${Math.max(pct, 6)}%` }} />
      </div>
      <ol className="mt-7 space-y-5">
        {DEVELOPMENT_CONSTRUCTION_STATUSES.map((stage, i) => {
          const done = i < current;
          const now = i === current;
          return (
            <li key={stage} aria-current={now ? 'step' : undefined} className="flex items-center gap-4">
              <span
                className={cn(
                  'flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold',
                  done && 'bg-emerald-400 text-slate-950',
                  now && 'bg-white text-slate-950 ring-4 ring-sky-400/30',
                  !done && !now && 'border border-white/20 text-white/50'
                )}
              >
                {done ? <Check className="h-4 w-4" aria-hidden="true" /> : i + 1}
              </span>
              <span className={cn('text-sm', now ? 'font-semibold text-white' : done ? 'text-white/80' : 'text-white/45')}>
                {t(`construction.${stage}`)}
                {now && <span className="ml-2 rounded-full bg-sky-400/15 px-2 py-0.5 text-[11px] font-semibold text-sky-200">{t('story.progress.now', 'Current stage')}</span>}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
};
