import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Development, DevelopmentBuilding } from '../../../../domain/types';
import type { ResidenceFigures } from '../../../../domain/residenceStory';
import { ACCENT } from './AccentTitle';
import { ConstructionProgress } from './ConstructionProgress';
import { Reveal } from './Reveal';
import { SectionIntro } from './SectionIntro';
import { useProjectDetailRows } from './useProjectDetailRows';

interface ProjectDetailsProps {
  development: Development;
  buildings: DevelopmentBuilding[];
  figures: ResidenceFigures;
  currency?: string;
  index: string;
}

/** "Project details": a hairline spec sheet beside the construction stages. */
export const ProjectDetails: React.FC<ProjectDetailsProps> = ({ development, buildings, figures, currency, index }) => {
  const { t } = useTranslation('developments');
  const rows = useProjectDetailRows(development, figures, buildings, currency);

  return (
    <section id="details" aria-labelledby="details-heading" className="scroll-mt-24 py-16 sm:py-24">
      <SectionIntro
        index={index}
        eyebrow={t('story.details.eyebrow', 'Project details')}
        title={t('story.details.title', { accent: ACCENT, defaultValue: 'Everything {{accent}}' })}
        accent={t('story.details.accent', 'at a glance')}
        titleId="details-heading"
      />
      <div className="mt-12 grid gap-10 lg:grid-cols-12 lg:gap-16">
        <Reveal className="lg:col-span-7">
          <dl className="divide-y divide-slate-200 border-y border-slate-200">
            {rows.map((row) => (
              <div key={row.key} className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-4 py-4 transition-colors hover:bg-slate-50/80 sm:px-2">
                <dt className="text-sm text-slate-500">{row.label}</dt>
                <dd className="break-words text-sm font-semibold text-slate-900 sm:text-[15px]">{row.value}</dd>
              </div>
            ))}
          </dl>
        </Reveal>
        <Reveal delay={0.12} className="lg:col-span-5">
          <div className="lg:sticky lg:top-24">
            <ConstructionProgress status={development.constructionStatus} />
          </div>
        </Reveal>
      </div>
    </section>
  );
};
