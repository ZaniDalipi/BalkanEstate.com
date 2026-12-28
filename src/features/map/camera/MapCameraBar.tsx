import React from 'react';
import { ChevronDown, ChevronUp, RotateCcw, RotateCw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import CompassNeedle from './CompassNeedle';
import { MAX_TILT_DEG } from './mapCamera';
import { useMapCamera } from './useMapCamera';

const BUTTON =
  'flex h-11 w-11 items-center justify-center rounded-full text-neutral-700 transition-colors hover:bg-white/60 disabled:opacity-35 disabled:hover:bg-transparent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary motion-reduce:transition-none landscape:h-8 landscape:w-8';
const ICON = { className: 'h-[18px] w-[18px]', strokeWidth: 2.2, 'aria-hidden': true } as const;

/**
 * Desktop and tablet bar to turn and tilt the map. Dragging with Shift held (or
 * with two fingers) does the same; the bar is for anyone who doesn't know that.
 */
const MapCameraBar: React.FC<{ map: google.maps.Map | null; isDrawing: boolean }> = ({ map, isDrawing }) => {
  const { t } = useTranslation('search');
  // Drawing needs a level map (areas follow north), so a move under way stops there.
  const camera = useMapCamera(isDrawing ? null : map);
  if (!camera.canMove || isDrawing) return null;

  const hint = t('map.camera.hint', 'Hold Shift and drag, or use two fingers, to turn and tilt the map');
  const button = (label: string, onClick: () => void, icon: React.ReactNode, disabled = false) => (
    <button type="button" onClick={onClick} disabled={disabled} aria-label={label} title={`${label}. ${hint}`} className={BUTTON}>
      {icon}
    </button>
  );

  return (
    <div role="group" aria-label={t('map.camera.title', 'Map angle')} className="thumb-glass relative flex items-center gap-0.5 rounded-full p-1.5 landscape:p-1">
      {button(t('map.camera.tiltMore', 'Tilt more'), camera.tiltMore, <ChevronUp {...ICON} />, camera.tilt >= Math.floor(MAX_TILT_DEG))}
      {button(t('map.camera.tiltLess', 'Tilt less'), camera.tiltLess, <ChevronDown {...ICON} />, camera.tilt === 0)}
      <span aria-hidden="true" className="mx-0.5 h-5 w-px bg-neutral-900/10" />
      {button(t('map.camera.turnLeft', 'Turn left'), camera.turnLeft, <RotateCcw {...ICON} />)}
      {button(t('map.camera.faceNorth', 'Point north up'), camera.faceNorth, <CompassNeedle heading={camera.heading} />)}
      {button(t('map.camera.turnRight', 'Turn right'), camera.turnRight, <RotateCw {...ICON} />)}
    </div>
  );
};

export default MapCameraBar;
