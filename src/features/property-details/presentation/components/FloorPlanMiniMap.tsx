import React, { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { PropertyImage } from '@/src/shared/types/models';
import { optimizeImageUrl } from '@/src/infrastructure/media/mediaConfig';
import { ArrowTopRightOnSquareIcon } from '@/src/shared/icons';
import { PhotoSpotSquare } from '@/src/shared/components/property/PhotoSpotMarker';
import { spotFloor } from '@/shared/utils/floorplans';
import { useMiniMapView } from './floor-plan/useMiniMapView';
import { useMiniMapGestures } from './floor-plan/useMiniMapGestures';
import MiniMapZoomBar from './floor-plan/MiniMapZoomBar';

interface FloorPlanMiniMapProps {
    planUrl: string;
    /** Card title, e.g. "Floor 1". */
    label: string;
    /** Which floor this card shows; only that floor's photos get squares. */
    floor: number;
    photos: PropertyImage[];
    activeIndex: number;
    onSelect: (index: number) => void;
    /** Open the plan full size (the Floor Plan tab). */
    onExpand: () => void;
}

/**
 * The floor plan card beside the photo in the Photos tab (Zillow style):
 * a green square for every placed photo, the one on screen in red with its
 * view cone, and a zoom slider. Tapping a square jumps to that photo.
 * Zoom and gestures live in ./floor-plan (useMiniMapView, useMiniMapGestures). The
 * plan is fitted into the card with container query units, so the sidebar never scrolls.
 */
const FloorPlanMiniMap: React.FC<FloorPlanMiniMapProps> = ({ planUrl, label, floor, photos, activeIndex, onSelect, onExpand }) => {
    const { t } = useTranslation(['property']);
    const [ratio, setRatio] = useState(4 / 3);
    const activeSpot = photos[activeIndex]?.floorplanSpot;
    const active = activeSpot && spotFloor(activeSpot) === floor ? activeSpot : undefined;
    const boxRef = useRef<HTMLDivElement>(null);
    const contentRef = useRef<HTMLDivElement>(null);
    const view = useMiniMapView({ boxRef, contentRef, active, ratio });
    const gestures = useMiniMapGestures(boxRef, view);
    const { zoom } = view;

    return (
        <section className="flex flex-col min-h-0 flex-1 rounded-lg bg-[#3b3f46] overflow-hidden">
            <header className="flex items-center justify-between px-3 md:px-4 pt-2 md:pt-3 pb-1.5 md:pb-2 flex-shrink-0">
                <h3 className="text-sm font-semibold text-white truncate">{label}</h3>
                <button
                    type="button"
                    onClick={onExpand}
                    className="p-1 -mr-1 rounded text-white/70 hover:text-white hover:bg-white/10 transition-colors"
                    aria-label={t('property:floorPlan.viewer.openFloorPlan', 'Open floor plan')}
                    title={t('property:floorPlan.viewer.openFloorPlan', 'Open floor plan')}
                >
                    <ArrowTopRightOnSquareIcon className="w-4 h-4" />
                </button>
            </header>

            {/* Plan, fitted to the card with container query units */}
            <div className="relative flex-1 min-h-[120px] px-2 pb-2 md:px-3 md:pb-3" style={{ containerType: 'size' }}>
                <div
                    ref={boxRef}
                    className={`relative mx-auto overflow-hidden rounded-md bg-white shadow-inner select-none ${zoom > 1.001 ? 'cursor-grab active:cursor-grabbing' : ''}`}
                    style={{ width: `min(100cqw, 100cqh * ${ratio})`, aspectRatio: String(ratio), touchAction: 'none' }}
                    onPointerDown={gestures.onPointerDown}
                    onPointerMove={gestures.onPointerMove}
                    onPointerUp={gestures.onPointerUp}
                    onPointerCancel={gestures.onPointerCancel}
                    onClickCapture={gestures.onClickCapture}
                >
                    {/* transform is written directly by write() */}
                    <div ref={contentRef} className="absolute inset-0" style={{ transformOrigin: '0 0', willChange: 'transform' }}>
                        <img
                            src={optimizeImageUrl(planUrl, { width: 1200, quality: 'auto' }) || planUrl}
                            alt=""
                            className="absolute inset-0 w-full h-full object-contain pointer-events-none"
                            draggable={false}
                            onLoad={(e) => {
                                const { naturalWidth: w, naturalHeight: h } = e.currentTarget;
                                if (w && h) setRatio(w / h);
                            }}
                        />
                        {photos.map((photo, i) => {
                            const spot = photo.floorplanSpot;
                            if (!spot || spotFloor(spot) !== floor) return null;
                            const isActive = i === activeIndex;
                            return (
                                <button
                                    key={photo.url}
                                    type="button"
                                    onClick={() => onSelect(i)}
                                    className="absolute w-6 h-6 -ml-3 -mt-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 rounded-sm"
                                    style={{
                                        left: `${spot.x}%`,
                                        top: `${spot.y}%`,
                                        transform: 'scale(var(--mini-inv, 1))',
                                        transition: 'var(--mini-ease, none)',
                                        zIndex: isActive ? 2 : 1,
                                    }}
                                    aria-label={t('property:floorPlan.viewer.showPhoto', 'Show photo {{n}}', { n: i + 1 })}
                                    aria-pressed={isActive}
                                >
                                    <span className="absolute left-1/2 top-1/2 pointer-events-none">
                                        <PhotoSpotSquare angle={spot.angle} active={isActive} size={isActive ? 13 : 11} coneLength={46} />
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                </div>
            </div>


            <MiniMapZoomBar view={view} />
        </section>
    );
};

export default FloorPlanMiniMap;
