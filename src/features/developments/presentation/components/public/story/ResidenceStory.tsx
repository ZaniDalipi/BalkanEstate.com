import React from 'react';
import { useTranslation } from 'react-i18next';
import { CalendarClock, HardHat } from 'lucide-react';
import type { Development } from '../../../../domain/types';
import { residencePhotos } from '../../../../domain/residencePhotos';
import { residenceTimeline } from '../../../../domain/timeline';
import { splitLead } from '../../../../domain/residenceStory';
import { ACCENT } from './AccentTitle';
import { SectionIntro } from './SectionIntro';
import { StoryPhoto } from './StoryPhoto';
import { Reveal } from './Reveal';

interface ResidenceStoryProps {
  development: Development;
  /** Sits under the text: the big figures. */
  children?: React.ReactNode;
}

/** "About the project": the serif headline, the description's lead set large, the rest, and a photo with the key date. */
export const ResidenceStory: React.FC<ResidenceStoryProps> = ({ development, children }) => {
  const { t, i18n } = useTranslation('developments');
  const { lead, rest } = splitLead(development.description);
  const photo = residencePhotos(development)[0];
  const timeline = residenceTimeline(development, i18n.language);
  const place = development.municipality || development.city;

  const badge = (
    <div className="flex items-center gap-3 rounded-2xl bg-white/95 p-4 shadow-xl ring-1 ring-slate-900/5 backdrop-blur">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary text-white">
        {timeline ? <CalendarClock className="h-5 w-5" aria-hidden="true" /> : <HardHat className="h-5 w-5" aria-hidden="true" />}
      </span>
      <div className="min-w-0">
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500">
          {timeline ? (timeline.kind === 'built' ? t('detail.yearBuilt', 'Year built') : t('detail.completion', 'Expected completion')) : t('wizard.constructionStatus', 'Construction status')}
        </p>
        <p className="font-display text-lg font-medium text-slate-900">
          {timeline ? (timeline.kind === 'built' ? timeline.year : timeline.date) : t(`construction.${development.constructionStatus}`)}
        </p>
      </div>
    </div>
  );

  return (
    <section id="overview" aria-labelledby="story-heading" className="scroll-mt-24 py-16 sm:py-24">
      <div className={photo ? 'grid gap-12 lg:grid-cols-12 lg:gap-16' : ''}>
        <div className={photo ? 'lg:col-span-7' : ''}>
          <SectionIntro
            index="01"
            eyebrow={t('story.about.eyebrow', 'About the project')}
            title={t('story.about.title', { accent: ACCENT, place, defaultValue: '{{accent}} in {{place}}' })}
            accent={t('story.about.accent', 'A new way of living')}
            titleId="story-heading"
          />
          {lead && (
            <Reveal delay={0.1}>
              <p className="mt-8 max-w-2xl whitespace-pre-line border-l-2 border-primary pl-5 text-lg leading-relaxed text-slate-900 sm:text-xl">{lead}</p>
            </Reveal>
          )}
          {rest.map((p, i) => (
            <Reveal key={i} delay={0.12}>
              <p className="mt-5 max-w-2xl whitespace-pre-line text-[15px] leading-[1.8] text-slate-600">{p}</p>
            </Reveal>
          ))}
        </div>
        {photo && (
          <Reveal delay={0.15} className="lg:col-span-5">
            <StoryPhoto url={photo} badge={badge} />
          </Reveal>
        )}
      </div>
      {children && <div className="mt-16 sm:mt-20">{children}</div>}
    </section>
  );
};
