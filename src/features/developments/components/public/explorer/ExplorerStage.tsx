import React from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { cn } from '@/src/lib/utils';
import { ExplorerCanvas } from './ExplorerCanvas';
import { PhonePanorama } from './PhonePanorama';
import { PHONE_CANVAS_WIDTH } from './canvasSize';
import { ViewSwitcher } from './ViewSwitcher';
import { FiltersOverlay } from './FiltersOverlay';
import { StageTopBar } from './StageTopBar';
import { useStageControls } from './immersive/useStageControls';
import { HIDE_WHEN_IMMERSED } from './dive/diveStyle';
import { OrbitView } from './orbit/OrbitView';
import { ExplorerStageControls } from './ExplorerStageControls';
import { useFloorPreview } from './floors/useFloorPreview';
import type { ExplorerStageProps } from './explorerStageProps';
import { StagePlaceholder } from './StagePlaceholder';
import { hasNameTags } from '../../../utils/nameTags';

export type { ExplorerStageProps };

/**
 * Full-bleed explorer layout (East Gate B2): the rendering edge to edge with
 * the breadcrumb, building chips, legend, camera arrows and zoom laid over it.
 * On phones the chips and legend flow below the image so they don't bury it, and
 * the image is drawn tall and swiped sideways (PhonePanorama).
 * ←/→ switch camera views; the full-screen toggle portals the stage to <body>.
 * While the buyer dives into an apartment the controls fade away (`group/stage`).
 */
export const ExplorerStage: React.FC<ExplorerStageProps> = (p) => {
  const { t } = useTranslation('developments');
  const targetKey = p.crumbs.map((c) => c.key).join('/');
  const level = p.floors?.find((f) => f.id === p.activeFloorId)?.level;
  const { fs, showFilters, setShowFilters, mode, setMode, onKeyDown, orbit, day } = useStageControls(p.views, p.viewIndex, p.onViewIndex, targetKey, level);
  const preview = useFloorPreview(p.unitsById, p.onPointFloor);
  const view = p.views[p.viewIndex];
  const full = fs.isFullscreen;

  const stage = (
    <section
      ref={fs.stageRef}
      aria-label={t('explorer.heading', 'Interactive project explorer')}
      onKeyDown={onKeyDown}
      style={full ? { zIndex: 4000 } : undefined}
      className={cn(
        'group/stage bg-slate-900',
        // Off full screen, desktop keeps the controls in bands above/below the
        // image so they never cover the top or ground-floor apartments.
        // In full screen the stage sets the safe-area insets its controls add (index.css, .explorer-stage-full).
        full ? 'explorer-stage-full fixed inset-0 flex items-center justify-center overflow-hidden' : 'relative w-full sm:pb-32 sm:pt-28 lg:pb-[4.5rem]'
      )}
    >
      {/* On phones a column: the docked top bar above the picture, then the picture itself. */}
      <div className={full ? 'absolute inset-0 flex items-center justify-center' : 'relative flex flex-col sm:static sm:block'}>
        {!view && <StagePlaceholder className="aspect-video" />}
        {view && (
          <PhonePanorama pictureKey={`${targetKey}:${view.viewKey}`} enabled={!full}>
            {/* Views of one building orbit into each other; a new building fades in, so drilling in after the glide reads as one move. */}
            <OrbitView viewKey={`${targetKey}:${view.viewKey}`} move={orbit.move}>
              <ExplorerCanvas
                view={view}
                unitsById={p.unitsById}
                matchedIds={p.matchedIds}
                buildingsById={p.buildingsById}
                entrancesById={p.entrancesById}
                buildingFacts={p.buildingFacts}
                mode={mode}
                onActivate={p.onActivate}
                fullscreen={full}
                focus={p.focus}
                onFocusArrive={p.onFocusArrive}
                openUnitId={p.openUnitId}
                litUnitIds={preview.litUnitIds}
                lights={day}
                className={full ? undefined : PHONE_CANVAS_WIDTH}
              />
            </OrbitView>
          </PhonePanorama>
        )}

        <StageTopBar
          crumbs={p.crumbs}
          onCrumb={p.onCrumb}
          actions={p.actions}
          filtersOpen={showFilters}
          onToggleFilters={() => setShowFilters((v) => !v)}
          activeFilters={p.activeFilters}
          fullscreen={full}
          onToggleFullscreen={fs.toggle}
          docked={!full}
        />

        <div className={cn('absolute bottom-[calc(var(--stage-safe-bottom,0px)+0.75rem)] left-1/2 z-10 -translate-x-1/2 lg:left-auto lg:right-[calc(var(--stage-safe-right,0px)+0.75rem)] lg:translate-x-0', HIDE_WHEN_IMMERSED)}>
          <ViewSwitcher views={p.views} index={p.viewIndex} onChange={orbit.switchTo} />
        </div>
      </div>

      <ExplorerStageControls
        day={day}
        fullscreen={full}
        buildings={p.buildings}
        activeBuildingId={p.activeBuildingId}
        onBuilding={p.onBuilding}
        floors={p.floors}
        activeFloorId={p.activeFloorId}
        onFloor={p.onFloor}
        onPreviewFloor={preview.setPreviewFloorId}
        legend={p.legend}
        selectedAvailability={p.selectedAvailability}
        onToggleAvailability={p.onToggleAvailability}
        showAvailability={mode === 'availability'}
        onToggleShowAvailability={() => setMode(mode === 'availability' ? 'clean' : 'availability')}
        showNamesSwitch={!!view && hasNameTags(view.hotspots)}
      />

      {showFilters && (
        <FiltersOverlay fullscreen={full} onClose={() => setShowFilters(false)}>
          {p.filters}
        </FiltersOverlay>
      )}
    </section>
  );

  return full && typeof document !== 'undefined' ? (
    <>
      <div className="aspect-video w-full bg-slate-900" aria-hidden="true" />
      {createPortal(stage, document.body)}
    </>
  ) : (
    stage
  );
};
