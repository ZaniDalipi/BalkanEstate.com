import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Development, DevelopmentBuilding, DevelopmentFloor, PublicUnit } from '../../../../domain/types';
import { hasActiveCriteria, type UnitCriteria } from '../../../../domain/unitFilters';
import { salesPhone } from '../../../../domain/salesPhone';
import { AvailabilityBar } from '../AvailabilityBar';
import { FollowCard } from '../FollowCard';
import { ResidenceLocation } from '../ResidenceLocation';
import { UnitFilters } from '../UnitFilters';
import { UnitsBrowser } from '../UnitsBrowser';
import { BuilderShowcase } from '../builder/BuilderShowcase';
import { scrollToSection } from '../hero/useResidenceSections';
import { ACCENT } from './AccentTitle';
import { AmenityList } from './AmenityList';
import { BuildingList } from './BuildingList';
import { ProjectDetails } from './ProjectDetails';
import { ResidenceGallery } from './ResidenceGallery';
import { ResidenceSpecs } from './profile/ResidenceSpecs';
import { ConstructionTimeline } from './profile/ConstructionTimeline';
import { PaymentPlanChapter } from './profile/PaymentPlanChapter';
import { ResidenceContactBand } from './ResidenceContactBand';
import { ResidenceContactBar } from './contact/ResidenceContactBar';
import { ResidenceFigures } from './ResidenceFigures';
import { ResidenceStory } from './ResidenceStory';
import { SectionIntro } from './SectionIntro';
import { SectionNav } from './SectionNav';
import { UnitMix } from './UnitMix';
import type { useResidenceStory } from './useResidenceStory';

interface ResidenceChaptersProps {
  development: Development;
  buildings: DevelopmentBuilding[];
  floors: DevelopmentFloor[];
  units: PublicUnit[];
  matchedUnits: PublicUnit[];
  criteria: UnitCriteria;
  setCriteria: (c: UnitCriteria) => void;
  story: ReturnType<typeof useResidenceStory>;
  /** The homes are still being fetched: placeholders instead of zeros and "no units". */
  unitsLoading?: boolean;
  onSection: (id: string) => void;
  openDeveloper?: () => void;
  onOpenUnit: (id: string) => void;
}

/** Everything under the explorer: the residence told chapter by chapter, its homes, location and contact. */
export const ResidenceChapters: React.FC<ResidenceChaptersProps> = ({ development, buildings, floors, units, matchedUnits, criteria, setCriteria, story, unitsLoading, onSection, openDeveloper, onOpenUnit }) => {
  const { t } = useTranslation('developments');
  const { chapters, currency } = story;
  const pickType = (beds: number) => {
    setCriteria({ ...criteria, beds: [beds] });
    scrollToSection('units');
  };

  return (
    <div className="mx-auto max-w-6xl px-4">
      <SectionNav sections={story.navSections} onSection={onSection} onViewHomes={() => scrollToSection('units')} phone={salesPhone(development)} />

      <ResidenceStory development={development}>
        <ResidenceFigures figures={story.figures} currency={currency} loading={unitsLoading} />
      </ResidenceStory>

      {chapters.has('gallery') && <ResidenceGallery index={chapters.get('gallery') ?? ''} photos={story.photos} developmentId={development.id} />}
      {chapters.has('types') && <UnitMix index={chapters.get('types') ?? ''} rows={story.mix} currency={currency} onPick={pickType} />}
      <ProjectDetails index={chapters.get('details') ?? ''} development={development} buildings={buildings} figures={story.figures} currency={currency} />
      {chapters.has('specs') && <ResidenceSpecs index={chapters.get('specs') ?? ''} specs={development.specifications ?? []} />}
      {chapters.has('timeline') && <ConstructionTimeline index={chapters.get('timeline') ?? ''} milestones={development.milestones ?? []} developmentId={development.id} />}
      {chapters.has('payment') && (
        <PaymentPlanChapter index={chapters.get('payment') ?? ''} plan={development.paymentPlan} priceFrom={story.figures.priceFrom} currency={currency} />
      )}
      {chapters.has('amenities') && <AmenityList index={chapters.get('amenities') ?? ''} amenities={story.amenities} />}
      {chapters.has('buildings') && <BuildingList index={chapters.get('buildings') ?? ''} buildings={buildings} floors={floors} />}

      <BuilderShowcase builder={development.builder} onOpenPage={openDeveloper} />

      <section id="units" aria-labelledby="units-heading" className="scroll-mt-24 py-16 sm:py-24">
        <SectionIntro
          index={chapters.get('units')}
          eyebrow={t('units.availabilityHeading', 'Availability')}
          title={t('story.units.title', { accent: ACCENT, defaultValue: 'Choose {{accent}}' })}
          accent={t('story.units.accent', 'your home')}
          titleId="units-heading"
        />
        {units.length > 0 && (
          <div className="mb-8 mt-10 rounded-2xl border border-slate-200 bg-slate-50/60 p-5">
            <AvailabilityBar units={units} />
          </div>
        )}
        {units.length > 0 && <UnitFilters units={units} criteria={criteria} onChange={setCriteria} matchCount={matchedUnits.length} className="mb-6" />}
        <UnitsBrowser units={matchedUnits} allUnits={units} slug={development.slug} onOpenUnit={onOpenUnit} filtered={hasActiveCriteria(criteria)} loading={unitsLoading} />
        <div className="mt-12">
          <FollowCard slug={development.slug} developmentName={development.name} />
        </div>
      </section>

      <ResidenceLocation development={development} index={chapters.get('location')} />

      <ResidenceContactBand development={development} onViewHomes={() => scrollToSection('units')} types={story.mix} />
      <ResidenceContactBar development={development} types={story.mix} />
    </div>
  );
};
