import React from 'react';
import { useTranslation } from 'react-i18next';
import { ACCENT } from './AccentTitle';
import { Reveal } from './Reveal';
import { SectionIntro } from './SectionIntro';

interface AmenityListProps {
  amenities: string[];
  index: string;
}

/** "Living here": the residence's amenities as a numbered editorial list. */
export const AmenityList: React.FC<AmenityListProps> = ({ amenities, index }) => {
  const { t } = useTranslation('developments');
  if (amenities.length === 0) return null;
  return (
    <section id="amenities" aria-labelledby="amenities-heading" className="scroll-mt-24 py-16 sm:py-24">
      <SectionIntro
        index={index}
        eyebrow={t('story.amenities.eyebrow', 'Living here')}
        title={t('story.amenities.title', { accent: ACCENT, defaultValue: 'Every detail, {{accent}}' })}
        accent={t('story.amenities.accent', 'carefully considered')}
        titleId="amenities-heading"
      />
      <ul className="mt-12 grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3">
        {amenities.map((a, i) => (
          <Reveal as="li" key={a} delay={Math.min(i, 8) * 0.05} className="group flex items-baseline gap-5 border-t border-slate-200 py-6">
            <span className="font-display text-sm italic text-primary tabular-nums">{String(i + 1).padStart(2, '0')}</span>
            <span className="text-lg font-medium text-slate-900 transition-transform duration-300 group-hover:translate-x-1 motion-reduce:transition-none">{a}</span>
          </Reveal>
        ))}
      </ul>
    </section>
  );
};
