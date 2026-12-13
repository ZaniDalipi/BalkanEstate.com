import React from 'react';
import { useTranslation } from 'react-i18next';
import {
  Building, Car, CircleDot, DoorOpen, Fan, Flame, Grid2x2, Layers, Leaf, LayoutPanelTop, ShieldCheck, ShowerHead, Snowflake, Sofa, Thermometer, UtensilsCrossed, Activity,
  type LucideIcon,
} from 'lucide-react';
import type { ResidenceSpec, SpecCategory } from '../../../../../domain/types';
import { ACCENT } from '../AccentTitle';
import { Reveal } from '../Reveal';
import { SectionIntro } from '../SectionIntro';

const ICON: Record<SpecCategory, LucideIcon> = {
  structure: Building,
  facade: LayoutPanelTop,
  windows: Grid2x2,
  insulation: Layers,
  heating: Flame,
  cooling: Snowflake,
  ventilation: Fan,
  flooring: Sofa,
  kitchen: UtensilsCrossed,
  bathrooms: ShowerHead,
  doors: DoorOpen,
  lifts: CircleDot,
  seismic: Activity,
  energy: Leaf,
  security: ShieldCheck,
  parking: Car,
  other: Thermometer,
};

/** "How it's built": each specification with its part's icon, in the owner's order. */
export const ResidenceSpecs: React.FC<{ specs: ResidenceSpec[]; index: string }> = ({ specs, index }) => {
  const { t } = useTranslation('developments');
  if (specs.length === 0) return null;
  return (
    <section id="specs" aria-labelledby="specs-heading" className="scroll-mt-24 py-16 sm:py-24">
      <SectionIntro
        index={index}
        eyebrow={t('story.specs.eyebrow', 'Specifications')}
        title={t('story.specs.title', { accent: ACCENT, defaultValue: 'Built to {{accent}}' })}
        accent={t('story.specs.accent', 'last')}
        titleId="specs-heading"
        lead={t('story.specs.lead', 'The materials and systems behind every home, as the developer specifies them.')}
      />
      <ul className="mt-12 grid gap-px overflow-hidden rounded-3xl border border-slate-200 bg-slate-200 sm:grid-cols-2 lg:grid-cols-3">
        {specs.map((s, i) => {
          const Icon = ICON[s.category] ?? Thermometer;
          return (
            <Reveal as="li" key={`${s.category}-${i}`} delay={Math.min(i, 8) * 0.04} className="flex gap-4 bg-white p-6">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary/[0.07] text-primary">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h3 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500">{t(`profile.specs.category.${s.category}`)}</h3>
                <p className="mt-1 break-words text-[15px] font-medium leading-snug text-slate-900">{s.text}</p>
              </div>
            </Reveal>
          );
        })}
      </ul>
    </section>
  );
};
