import React from 'react';
import { cn } from '@/src/shared/utils/cn';
import { AccentTitle } from './AccentTitle';
import { Reveal } from './Reveal';

interface SectionIntroProps {
  /** Two-digit chapter number, e.g. "02". */
  index?: string;
  eyebrow: string;
  title: string;
  accent: string;
  titleId: string;
  /** A sentence under the title. */
  lead?: React.ReactNode;
  tone?: 'paper' | 'night';
  className?: string;
}

/** The opening of a residence-page chapter: a numbered small-caps eyebrow, the serif title and its lead. */
export const SectionIntro: React.FC<SectionIntroProps> = ({ index, eyebrow, title, accent, titleId, lead, tone = 'paper', className }) => (
  <Reveal className={cn('max-w-3xl', className)}>
    <p className={cn('mb-4 flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.22em]', tone === 'night' ? 'text-sky-200' : 'text-primary')}>
      {index && <span className="tabular-nums">{index}</span>}
      <span className={cn('h-px w-10', tone === 'night' ? 'bg-sky-200/60' : 'bg-primary/40')} aria-hidden="true" />
      {eyebrow}
    </p>
    <AccentTitle id={titleId} text={title} accent={accent} tone={tone} />
    {lead && <p className={cn('mt-5 text-base leading-relaxed sm:text-lg', tone === 'night' ? 'text-slate-300' : 'text-slate-600')}>{lead}</p>}
  </Reveal>
);
