import { toIntlLocale } from '@/src/shared/utils/intlLocale';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Check } from 'lucide-react';
import { optimizeImageUrl } from '@/config/mediaConfig';
import { cn } from '@/src/lib/utils';
import type { ResidenceMilestone } from '../../../../types';
import { ResidencePhotoViewer } from '../../gallery/ResidencePhotoViewer';
import { ACCENT } from '../AccentTitle';
import { Reveal } from '../Reveal';
import { SectionIntro } from '../SectionIntro';

/** "March 2026", read in UTC like it is stored. */
const monthLabel = (iso: string, lang: string) => new Date(iso).toLocaleDateString(toIntlLocale(lang), { month: 'long', year: 'numeric', timeZone: 'UTC' });

/**
 * "Construction timeline": milestones down a line, done ones ticked, the first
 * one still to come marked as next; a milestone's photo opens full screen.
 */
export const ConstructionTimeline: React.FC<{ milestones: ResidenceMilestone[]; index: string; developmentId?: string }> = ({ milestones, index, developmentId }) => {
  const { t, i18n } = useTranslation('developments');
  const [photo, setPhoto] = useState<string | null>(null);
  if (milestones.length === 0) return null;
  const next = milestones.findIndex((m) => !m.done);

  return (
    <section id="timeline" aria-labelledby="timeline-heading" className="scroll-mt-24 py-16 sm:py-24">
      <SectionIntro
        index={index}
        eyebrow={t('story.timeline.eyebrow', 'Construction')}
        title={t('story.timeline.title', { accent: ACCENT, defaultValue: 'Step by step, {{accent}}' })}
        accent={t('story.timeline.accent', 'on schedule')}
        titleId="timeline-heading"
      />
      <ol className="relative mt-12 max-w-3xl border-l-2 border-slate-200 pl-8 sm:ml-4">
        {milestones.map((m, i) => {
          const isNext = i === next;
          return (
            <Reveal as="li" key={`${m.date}-${i}`} delay={Math.min(i, 6) * 0.06} className="relative pb-10 last:pb-0">
              <span
                className={cn(
                  'absolute -left-[2.85rem] top-0 flex h-9 w-9 items-center justify-center rounded-full ring-4 ring-white',
                  m.done ? 'bg-emerald-500 text-white' : isNext ? 'bg-primary text-white' : 'border-2 border-slate-300 bg-white'
                )}
                aria-hidden="true"
              >
                {m.done ? <Check className="h-4 w-4" /> : isNext ? <span className="h-2 w-2  rounded-full bg-white motion-reduce:animate-none" /> : null}
              </span>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                {monthLabel(m.date, i18n.language)}
                <span className="sr-only"> · </span>
                <span className={cn('ml-2 rounded-full px-2 py-0.5 text-[10px] tracking-[0.1em]', m.done ? 'bg-emerald-50 text-emerald-700' : isNext ? 'bg-primary/10 text-primary' : 'bg-slate-100 text-slate-600')}>
                  {m.done ? t('story.timeline.done', 'Done') : isNext ? t('story.timeline.next', 'Next') : t('story.timeline.planned', 'Planned')}
                </span>
              </p>
              <h3 className="mt-2 font-display text-2xl font-medium text-slate-900">{m.title}</h3>
              {m.note && <p className="mt-1 text-[15px] leading-relaxed text-slate-600">{m.note}</p>}
              {m.photoUrl && (
                <button
                  type="button"
                  onClick={() => setPhoto(m.photoUrl as string)}
                  aria-label={t('story.timeline.photo', { title: m.title, defaultValue: 'Photo: {{title}}' })}
                  className="mt-4 block overflow-hidden rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                >
                  <img src={optimizeImageUrl(m.photoUrl, { width: 640 })} alt="" loading="lazy" decoding="async" className="aspect-[16/10] w-72 object-cover transition-transform duration-500 motion-reduce:transition-none" />
                </button>
              )}
            </Reveal>
          );
        })}
      </ol>
      {photo && <ResidencePhotoViewer photos={[photo]} developmentId={developmentId} start={0} onClose={() => setPhoto(null)} />}
    </section>
  );
};
