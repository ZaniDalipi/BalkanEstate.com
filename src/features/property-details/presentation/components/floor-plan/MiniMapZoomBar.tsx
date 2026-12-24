import React, { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { MagnifyingGlassMinusIcon, MagnifyingGlassPlusIcon } from '@/src/shared/icons';
import { MINI_MAX_ZOOM as MAX_ZOOM, type MiniMapView } from './useMiniMapView';

/**
 * The mini map's zoom bar: −, a slider, +. A drawn slider rather than
 * <input type="range">: iOS Safari ignores the track height on a styled range input
 * and paints it as a tall pill.
 */
const MiniMapZoomBar: React.FC<{ view: MiniMapView }> = ({ view }) => {
  const { t } = useTranslation(['property']);
  const { zoom, viewRef, setView, zoomAbout, focusPoint } = view;
  const trackRef = useRef<HTMLDivElement>(null);
  const [sliding, setSliding] = useState(false);
  const zoomFromTrack = (clientX: number) => {
    const r = trackRef.current!.getBoundingClientRect();
    const f = Math.min(1, Math.max(0, (clientX - r.left) / r.width));
    const p = focusPoint();
    zoomAbout(1 + f * (MAX_ZOOM - 1), p.x, p.y);
  };
  const step = (delta: number) => {
    const p = focusPoint();
    zoomAbout(Math.round((viewRef.current.z + delta) * 2) / 2, p.x, p.y, true);
  };
  const pct = ((zoom - 1) / (MAX_ZOOM - 1)) * 100;
  return (
    <div className="flex-shrink-0 flex items-center justify-center gap-2 h-11 px-3 bg-black/80 text-white">
        <button
            type="button"
            onClick={() => step(-0.5)}
            disabled={zoom <= 1.001}
            className="w-8 h-8 flex items-center justify-center rounded-full text-white/80 hover:text-white hover:bg-white/10 disabled:opacity-40 transition"
            aria-label={t('property:floorPlan.viewer.zoomOut', 'Zoom out')}
        >
            <MagnifyingGlassMinusIcon className="w-4 h-4" />
        </button>
        <div
            ref={trackRef}
            role="slider"
            tabIndex={0}
            aria-label={t('property:floorPlan.viewer.zoomLevel', 'Zoom level')}
            aria-valuemin={1}
            aria-valuemax={MAX_ZOOM}
            aria-valuenow={Math.round(zoom * 10) / 10}
            aria-valuetext={`${Math.round(zoom * 100)}%`}
            className="relative flex-1 max-w-[200px] h-8 flex items-center cursor-pointer touch-none select-none rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
            onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                setSliding(true);
                zoomFromTrack(e.clientX);
            }}
            onPointerMove={(e) => { if (sliding) zoomFromTrack(e.clientX); }}
            onPointerUp={() => setSliding(false)}
            onPointerCancel={() => setSliding(false)}
            onKeyDown={(e) => {
                const p = focusPoint();
                const keys: Record<string, number> = { ArrowRight: 0.25, ArrowUp: 0.25, ArrowLeft: -0.25, ArrowDown: -0.25 };
                if (e.key in keys) { e.preventDefault(); zoomAbout(viewRef.current.z + keys[e.key], p.x, p.y, true); }
                else if (e.key === 'Home') { e.preventDefault(); setView({ z: 1, x: 0, y: 0 }, true); }
                else if (e.key === 'End') { e.preventDefault(); zoomAbout(MAX_ZOOM, p.x, p.y, true); }
            }}
        >
            <span className="absolute inset-x-0 h-1.5 rounded-full bg-white/25 overflow-hidden" aria-hidden="true">
                <span className="block h-full bg-white rounded-full" style={{ width: `${pct}%` }} />
            </span>
            <span
                className={`absolute w-5 h-5 -ml-2.5 rounded-full bg-white shadow-md transition-transform ${sliding ? 'scale-110' : ''}`}
                style={{ left: `${pct}%` }}
                aria-hidden="true"
            />
        </div>
        <button
            type="button"
            onClick={() => step(0.5)}
            disabled={zoom >= MAX_ZOOM - 0.001}
            className="w-8 h-8 flex items-center justify-center rounded-full text-white/80 hover:text-white hover:bg-white/10 disabled:opacity-40 transition"
            aria-label={t('property:floorPlan.viewer.zoomIn', 'Zoom in')}
        >
            <MagnifyingGlassPlusIcon className="w-4 h-4" />
        </button>
    </div>
  );
};

export default MiniMapZoomBar;
