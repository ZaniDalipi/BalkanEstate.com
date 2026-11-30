import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { Development, DevelopmentBuilding, PublicUnit, UnitsSummary } from '../../../types';
import { hasCoordinates, residenceChapters, residenceFigures, unitMix } from '../../../utils/residenceStory';
import type { NavSection } from '../hero/ResidenceNav';

interface Args {
  /** Undefined while it loads. */
  development?: Development;
  units: PublicUnit[];
  buildings: DevelopmentBuilding[];
  summary?: UnitsSummary;
  /** The residence's own sections (the builder's page among them). */
  sections: NavSection[];
}

/** What the residence page's chapters show, their numbers, and the chapter bar's entries in reading order. */
export function useResidenceStory({ development, units, buildings, summary, sections }: Args) {
  const { t } = useTranslation('developments');
  const figures = useMemo(() => residenceFigures(units, buildings, summary), [units, buildings, summary]);
  const mix = useMemo(() => unitMix(units), [units]);
  const amenities = development?.amenities ?? [];
  const chapters = residenceChapters({
    types: mix.length > 0,
    amenities: amenities.length > 0,
    buildings: buildings.length > 1,
    location: !!development && hasCoordinates(development),
  });

  const labels: Record<string, string> = {
    overview: t('detail.overview', 'Overview'),
    types: t('story.mix.eyebrow', 'Apartment types'),
    details: t('story.details.eyebrow', 'Project details'),
    amenities: t('story.amenities.eyebrow', 'Living here'),
    buildings: t('detail.buildings', 'Buildings'),
    units: t('units.heading', 'Available homes'),
    location: t('detail.location', 'Location'),
  };
  // In reading order: the builder's section sits just before the homes.
  const builder = sections.filter((s) => s.id === 'builder');
  const navSections: NavSection[] = [...chapters.keys()].flatMap((id) => [...(id === 'units' ? builder : []), { id, label: labels[id] }]);

  return { figures, mix, amenities, chapters, navSections, currency: summary?.currency || 'EUR' };
}
