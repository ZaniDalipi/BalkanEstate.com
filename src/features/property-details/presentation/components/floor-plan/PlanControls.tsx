import React from 'react';
import { useTranslation } from 'react-i18next';
import { MagnifyingGlassPlusIcon, MagnifyingGlassMinusIcon, ArrowPathIcon, MapPinIcon } from '@/src/shared/icons';
import type { FloorplanLevel } from '@/src/shared/types/models';

interface Props {
  zoom: (direction: 'in' | 'out') => void;
  resetTransform: () => void;
  annotating: boolean;
  toggleAnnotate: () => void;
  floors: FloorplanLevel[];
  floor: number;
  selectFloor: (i: number) => void;
  floorLabel: (i: number) => string;
  spottedCount: number;
  showSpots: boolean;
  setShowSpots: (show: boolean) => void;
}

const roundButton = 'w-11 h-11 rounded-full bg-white text-neutral-800 shadow-lg flex items-center justify-center hover:bg-neutral-100 active:scale-95 transition';

/** Over the plan: zoom and annotate buttons, the phone's floor switcher, the photo squares toggle. */
const PlanControls: React.FC<Props> = ({
  zoom, resetTransform, annotating, toggleAnnotate, floors, floor, selectFloor, floorLabel, spottedCount, showSpots, setShowSpots,
}) => {
  const { t } = useTranslation(['property']);
  return (
    <>
      {/* Zoom controls (Zillow-style round buttons) */}
      <div className="absolute top-4 right-4 z-30 flex flex-col items-center gap-3">
          <button type="button" onClick={() => zoom('in')} className={roundButton} aria-label={t('property:floorPlan.viewer.zoomIn', 'Zoom in')}>
              <MagnifyingGlassPlusIcon className="w-5 h-5" />
          </button>
          <button type="button" onClick={() => zoom('out')} className={roundButton} aria-label={t('property:floorPlan.viewer.zoomOut', 'Zoom out')}>
              <MagnifyingGlassMinusIcon className="w-5 h-5" />
          </button>
          <button
              type="button"
              onClick={resetTransform}
              className={`${roundButton} !w-9 !h-9`}
              aria-label={t('property:floorPlan.viewer.fitToScreen', 'Fit to screen')}
              title={t('property:floorPlan.viewer.fitToScreenShortcut', 'Fit to screen (0)')}
          >
              <ArrowPathIcon className="w-4 h-4" />
          </button>
          <button
              type="button"
              onClick={toggleAnnotate}
              className={`${roundButton} !w-9 !h-9 ${annotating ? '!bg-amber-400 !text-neutral-900' : ''}`}
              aria-label={t('property:floorPlan.viewer.annotateMode', 'Annotate mode')}
              aria-pressed={annotating}
              title={t('property:floorPlan.viewer.annotateTitle', 'Click on the floor plan to add room labels')}
          >
              <MapPinIcon className="w-4 h-4" />
          </button>
      </div>

      {/* Floor switcher on phones (the sidebar's floor cards take over from md up) */}
      {floors.length > 1 && (
          <div className="md:hidden absolute top-4 left-4 right-20 z-30 flex gap-2 overflow-x-auto [scrollbar-width:none]">
              {floors.map((f, i) => (
                  <button
                      key={f.url}
                      type="button"
                      onClick={() => selectFloor(i)}
                      aria-pressed={i === floor}
                      className={`flex-shrink-0 h-9 px-4 rounded-full text-sm shadow-lg transition-colors ${i === floor ? 'bg-blue-600 text-white font-semibold' : 'bg-white text-neutral-800'}`}
                  >
                      {floorLabel(i)}
                  </button>
              ))}
          </div>
      )}

      {/* Show / hide the photo squares */}
      {spottedCount > 0 && (
          <label className="absolute bottom-4 right-4 z-30 flex items-center gap-3 px-3 py-2 rounded-full bg-black/45 backdrop-blur-sm cursor-pointer select-none">
              <span className="text-sm font-medium">{t('property:floorPlan.viewer.photosTab', 'Photos')}</span>
              <input type="checkbox" className="sr-only peer" checked={showSpots} onChange={(e) => setShowSpots(e.target.checked)} />
              <span className="relative w-10 h-6 rounded-full bg-white/30 peer-checked:bg-blue-600 transition-colors after:absolute after:top-0.5 after:left-0.5 after:w-5 after:h-5 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:after:translate-x-4" />
          </label>
      )}
    </>
  );
};

export default PlanControls;
