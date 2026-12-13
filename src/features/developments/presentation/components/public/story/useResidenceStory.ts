import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { Development, DevelopmentBuilding, PublicUnit, UnitsSummary } from '../../../../domain/types';
import { residencePhotos } from '../../../../domain/residencePhotos';
import { hasCoordinates, residenceChapters, residenceFigures, unitMix } from '../../../../domain/residenceStory';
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
  const photos = development ? residencePhotos(development) : [];
  const chapters = residenceChapters({
    gallery: photos.length > 1,
    types: mix.length > 0,
    amenities: amenities.length > 0,
    specs: !!development?.specifications?.length,
    timeline: !!development?.milestones?.length,
    payment: !!development?.paymentPlan?.steps?.length,
    buildings: buildings.length > 1,
    location: !!development && (hasCoordinates(development) || !!development.nearby?.length),
  });

  const labels: Record<string, string> = {
    overview: t('detail.overview', 'Overview'),
    gallery: t('story.gallery.eyebrow', 'Gallery'),
    types: t('story.mix.eyebrow', 'Apartment types'),
    details: t('story.details.eyebrow', 'Project details'),
    specs: t('story.specs.eyebrow', 'Specifications'),
    timeline: t('story.timeline.eyebrow', 'Construction'),
    payment: t('story.payment.eyebrow', 'Payment plan'),
    amenities: t('story.amenities.eyebrow', 'Living here'),
    buildings: t('detail.buildings', 'Buildings'),
    units: t('units.heading', 'Available homes'),
    location: t('detail.location', 'Location'),
  };
  // In reading order: the builder's section sits just before the homes.
  const builder = sections.filter((s) => s.id === 'builder');
  const navSections: NavSection[] = [...chapters.keys()].flatMap((id) => [...(id === 'units' ? builder : []), { id, label: labels[id] }]);

  return { figures, mix, photos, amenities, chapters, navSections, currency: summary?.currency || 'EUR' };
}
