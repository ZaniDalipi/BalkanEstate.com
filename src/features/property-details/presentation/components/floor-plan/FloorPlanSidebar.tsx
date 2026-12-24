import React from 'react';
import { useTranslation } from 'react-i18next';
import type { FloorplanLevel } from '@/src/shared/types/models';
import FloorPlanMiniMap from '../FloorPlanMiniMap';
import PlanLabelsPanel from './PlanLabelsPanel';
import type { PlanPhotos } from './usePlanPhotos';
import type { FloorPlanNotes } from './useFloorPlanNotes';

interface Props {
  summary?: string[];
  floors: FloorplanLevel[];
  floor: number;
  selectFloor: (i: number) => void;
  floorLabel: (i: number) => string;
  photos: PlanPhotos;
  notes: FloorPlanNotes;
}

/** Sidebar: facts, then the plan cards (Photos tab) or the room labels (Floor Plan tab). */
const FloorPlanSidebar: React.FC<Props> = ({ summary, floors, floor, selectFloor, floorLabel, photos, notes }) => {
  const { t } = useTranslation(['property']);
  const { tab, setTab, allPhotos, activePhoto, selectPhoto, spottedCount } = photos;
  return (
    <aside
        className={`${tab === 'plan' ? 'hidden md:flex' : 'flex'} flex-col gap-3 md:gap-4 flex-shrink-0 min-h-0 h-[55%] md:h-auto md:w-[380px] lg:w-[420px] p-2 md:p-5 bg-[#2a2d33] border-t md:border-t-0 md:border-l border-black/60`}
    >
        {summary && summary.length > 0 && (
            <div className="hidden md:block space-y-1 text-sm text-white/85 flex-shrink-0">
                {summary.map((line) => <p key={line}>{line}</p>)}
            </div>
        )}

        {tab === 'photos' ? (
            <>
                {spottedCount > 0 && (
                    <p className="hidden md:block text-[15px] text-white flex-shrink-0">
                        {t('property:floorPlan.viewer.jumpHint', 'Jump to a photo by tapping on a green square')}
                    </p>
                )}
                {/* One card per floor (Zillow style); a phone shows just the current floor */}
                <div className="flex-1 min-h-0 flex flex-col gap-3 overflow-y-auto overscroll-contain [scrollbar-width:thin]">
                    {floors.map((f, i) => (
                        <div key={f.url} className={`${i === floor ? 'flex' : 'hidden md:flex'} flex-col flex-1 ${floors.length > 2 ? 'md:min-h-[220px]' : 'min-h-0'}`}>
                            <FloorPlanMiniMap
                                planUrl={f.url}
                                label={floorLabel(i)}
                                floor={i}
                                photos={allPhotos}
                                activeIndex={activePhoto}
                                onSelect={selectPhoto}
                                onExpand={() => { selectFloor(i); setTab('plan'); }}
                            />
                        </div>
                    ))}
                </div>
            </>
        ) : (
            <PlanLabelsPanel floors={floors} floor={floor} selectFloor={selectFloor} floorLabel={floorLabel} notes={notes} />
        )}

        <p className="hidden md:block mt-auto text-xs text-white/50 leading-relaxed flex-shrink-0">
            {t('property:floorPlan.viewer.disclaimer', 'Floor plans are approximate and not for design purposes.')}
        </p>
    </aside>
  );
};

export default FloorPlanSidebar;
