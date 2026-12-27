import React, { useMemo, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft } from 'lucide-react';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { usePublicDevelopment, usePublicDevelopmentUnits } from '../../hooks';
import { useExplorerUrlState } from '../../hooks/useExplorerUrlState';
import { useUnitDrawer } from '../../hooks/useUnitDrawer';
import { filterUnits } from '../../utils/unitFilters';
import { LoadingState, ErrorState } from '../shared/States';
import { ResidenceExplorer } from './explorer/ResidenceExplorer';
import { ApartmentDetailsDrawer } from './explorer/drawer/ApartmentDetailsDrawer';
import { useResidenceChrome } from './hero/useResidenceChrome';
import { useResidenceSections } from './hero/useResidenceSections';
import { ReopenedResidencePhoto } from './gallery/ReopenedResidencePhoto';
import { ResidenceChapters } from './story/ResidenceChapters';
import { useResidenceStory } from './story/useResidenceStory';

/**
 * Public residence page. The interactive explorer is the full-bleed hero
 * (East Gate B2): camera views with apartments drawn on the facade, the
 * building drill-down and the details drawer; with nothing published the
 * cover hero takes its place. Filters live in the URL and drive the explorer
 * and the unit grid alike; `?unit=` opens the drawer from either.
 */
const PublicDevelopmentPage: React.FC = () => {
  const { t } = useTranslation('developments');
  const { slug } = useParams();
  const { development, buildings, floors, entrances, isLoading, error } = usePublicDevelopment(slug);
  const { units, summary, isLoading: unitsLoading } = usePublicDevelopmentUnits(slug);
  const explorerRef = useRef<HTMLDivElement>(null);
  const { criteria, setCriteria, nav, setNav } = useExplorerUrlState();
  const drawer = useUnitDrawer();
  const matchedUnits = useMemo(() => filterUnits(units, criteria), [units, criteria]);

  // "The builder" opens the company's own page; the other sections scroll.
  const { sections, onSection, openDeveloper } = useResidenceSections(development);
  const chrome = useResidenceChrome({ development, summary, sections, onSection });
  const story = useResidenceStory({ development, units, buildings, summary, sections });

  if (isLoading) {
    return (
      <main className="mx-auto w-full max-w-6xl px-4 py-8">
        <LoadingState rows={4} />
      </main>
    );
  }
  if (error || !development) {
    return (
      <main className="mx-auto w-full max-w-6xl px-4 py-8">
        <ErrorState message={t('errors.notFound', 'Not found')} />
        <button type="button" onClick={() => navigate(paths.developments())} className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {t('public.backToList', 'Back to developments')}
        </button>
      </main>
    );
  }

  return (
    <main className="w-full overflow-x-clip bg-white pb-36 lg:pb-12">
      {!chrome.desktop && (
        <div className="mx-auto max-w-6xl px-4 pt-4">
          <button type="button" onClick={() => navigate(paths.developments(), { direction: 'back' })} className="mb-2 inline-flex min-h-[44px] items-center gap-1 text-sm font-medium text-slate-500 hover:text-slate-900">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            {t('public.backToList', 'Back to developments')}
          </button>
        </div>
      )}

      <div ref={explorerRef}>
        <ResidenceExplorer
          slug={development.slug}
          residenceName={development.name}
          buildings={buildings}
          floors={floors}
          entrances={entrances}
          units={units}
          criteria={criteria}
          onCriteriaChange={setCriteria}
          nav={nav}
          onNavChange={setNav}
          onOpenUnit={drawer.open}
          openUnitId={drawer.unitId}
          city={development.city}
          country={development.country}
          header={chrome.header}
          fallback={chrome.fallback}
          immersive={chrome.immersive}
        />
      </div>

      <ResidenceChapters
        development={development}
        buildings={buildings}
        floors={floors}
        units={units}
        matchedUnits={matchedUnits}
        criteria={criteria}
        setCriteria={setCriteria}
        story={story}
        unitsLoading={unitsLoading}
        onSection={onSection}
        openDeveloper={openDeveloper}
        onOpenUnit={drawer.open}
      />

      <ApartmentDetailsDrawer
        slug={development.slug}
        unitId={drawer.unitId}
        onClose={drawer.close}
        preview={units.find((u) => u.id === drawer.unitId)}
        revealRef={explorerRef}
        floors={floors}
      />
      <ReopenedResidencePhoto photos={[...story.photos, ...(development.milestones ?? []).flatMap((m) => m.photoUrl ?? [])]} developmentId={development.id} />
    </main>
  );
};

export default PublicDevelopmentPage;
