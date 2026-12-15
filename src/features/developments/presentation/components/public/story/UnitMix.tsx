import React from 'react';
import { useTranslation } from 'react-i18next';
import type { UnitMixRow } from '../../../../domain/residenceStory';
import { ACCENT } from './AccentTitle';
import { SectionIntro } from './SectionIntro';
import { Reveal } from './Reveal';
import { UnitMixCard } from './UnitMixCard';

interface UnitMixProps {
  rows: UnitMixRow[];
  currency?: string;
  /** Show the homes with this many bedrooms (0: studios). */
  onPick: (beds: number) => void;
  index: string;
}

/** Columns that leave no card alone on its row: 5 types sit in 5 columns, 6 in 3. */
const GRID: Record<number, string> = { 1: 'sm:grid-cols-2', 2: 'sm:grid-cols-2', 3: 'sm:grid-cols-3', 4: 'sm:grid-cols-2 lg:grid-cols-4', 5: 'sm:grid-cols-3 lg:grid-cols-5' };

/** "Apartment types": one card per bedroom count; each opens those homes in the list below. */
export const UnitMix: React.FC<UnitMixProps> = ({ rows, currency, onPick, index }) => {
  const { t } = useTranslation('developments');
  if (rows.length === 0) return null;
  const withPlan = rows.some((r) => r.plan);
  return (
    <section id="types" aria-labelledby="types-heading" className="scroll-mt-24 py-16 sm:py-24">
      <SectionIntro
        index={index}
        eyebrow={t('story.mix.eyebrow', 'Apartment types')}
        title={t('story.mix.title', { accent: ACCENT, defaultValue: 'A home for {{accent}}' })}
        accent={t('story.mix.accent', 'every chapter of life')}
        titleId="types-heading"
        lead={t('story.mix.lead', 'From compact studios to generous family homes. Choose a type to see every apartment that is still for sale.')}
      />
      <ul className={`mt-12 grid gap-5 ${GRID[rows.length] ?? 'sm:grid-cols-2 lg:grid-cols-3'}`}>
        {rows.map((row, i) => (
          <Reveal as="li" key={row.beds} delay={Math.min(i, 5) * 0.07}>
            <UnitMixCard row={row} currency={currency} onPick={onPick} withPlan={withPlan} />
          </Reveal>
        ))}
      </ul>
    </section>
  );
};
