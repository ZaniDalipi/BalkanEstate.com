import React from 'react';
import { useTranslation } from 'react-i18next';
import type { DevelopmentBuilding, DevelopmentFloor } from '../../../../domain/types';
import { ACCENT } from './AccentTitle';
import { Reveal } from './Reveal';
import { SectionIntro } from './SectionIntro';

interface BuildingListProps {
  buildings: DevelopmentBuilding[];
  floors: DevelopmentFloor[];
  index: string;
}

/** "The buildings": each one's storeys and how many of its homes are still for sale. */
export const BuildingList: React.FC<BuildingListProps> = ({ buildings, floors, index }) => {
  const { t } = useTranslation('developments');
  if (buildings.length === 0) return null;
  return (
    <section id="buildings" aria-labelledby="buildings-heading" className="scroll-mt-24 py-16 sm:py-24">
      <SectionIntro
        index={index}
        eyebrow={t('detail.buildings', 'Buildings')}
        title={t('story.buildings.title', { accent: ACCENT, defaultValue: 'Get to know {{accent}}' })}
        accent={t('story.buildings.accent', 'each building')}
        titleId="buildings-heading"
      />
      <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {buildings.map((b, i) => {
          const storeys = b.totalFloors ?? floors.filter((f) => f.buildingId === b.id).length;
          const units = b.stats?.units ?? 0;
          const available = b.stats?.available ?? 0;
          return (
            <Reveal as="li" key={b.id} delay={Math.min(i, 5) * 0.07} className="rounded-2xl border border-slate-200 bg-gradient-to-b from-white to-slate-50 p-6">
              <h3 className="font-display text-2xl font-medium text-slate-900">{b.name}</h3>
              {b.description && <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-slate-600">{b.description}</p>}
              <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-slate-200 pt-4 text-sm">
                <div>
                  <dt className="text-xs text-slate-500">{t('story.figures.floors', 'Storeys')}</dt>
                  <dd className="mt-0.5 font-semibold text-slate-900">{storeys || '—'}</dd>
                </div>
                {units > 0 && (
                  <div>
                    <dt className="text-xs text-slate-500">{t('story.figures.homes', 'Homes')}</dt>
                    <dd className="mt-0.5 font-semibold text-emerald-700">{t('story.mix.availableOf', { available, total: units, defaultValue: '{{available}} of {{total}} available' })}</dd>
                  </div>
                )}
              </dl>
            </Reveal>
          );
        })}
      </ul>
    </section>
  );
};
