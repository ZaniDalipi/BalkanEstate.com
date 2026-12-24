import React from 'react';
import { useTranslation } from 'react-i18next';
import type { FloorplanLevel } from '@/src/shared/types/models';
import { optimizeImageUrl } from '@/src/infrastructure/media/mediaConfig';
import { namedNotes, notesOnFloor } from '../../../domain/floorPlanNotes';
import { roomTypeStyle } from './roomTypeStyles';
import type { FloorPlanNotes } from './useFloorPlanNotes';

interface Props {
  floors: FloorplanLevel[];
  floor: number;
  selectFloor: (i: number) => void;
  floorLabel: (i: number) => string;
  notes: FloorPlanNotes;
}

/** The Floor Plan tab's sidebar: floor cards, then this floor's room labels. */
const PlanLabelsPanel: React.FC<Props> = ({ floors, floor, selectFloor, floorLabel, notes }) => {
  const { t } = useTranslation(['property']);
  const labelled = namedNotes(notesOnFloor(notes.notes, floor));
  return (
    <div className="flex-1 min-h-0 flex flex-col gap-3">
        {floors.length > 1 && (
            <div className="flex-shrink-0 grid grid-cols-2 gap-3 max-h-[60%] overflow-y-auto overscroll-contain pr-1 [scrollbar-width:thin]">
                {floors.map((f, i) => (
                    <button
                        key={f.url}
                        type="button"
                        onClick={() => selectFloor(i)}
                        aria-pressed={i === floor}
                        className={`rounded-md overflow-hidden text-left ring-2 transition-colors ${i === floor ? 'ring-blue-500' : 'ring-transparent hover:ring-white/40'}`}
                    >
                        <span className="block bg-white">
                            <img
                                src={optimizeImageUrl(f.url, { width: 360, quality: 'auto' }) || f.url}
                                alt=""
                                loading="lazy"
                                className="block w-full h-24 object-contain"
                            />
                        </span>
                        <span className={`block px-2 py-1 text-center text-xs font-semibold truncate ${i === floor ? 'bg-blue-600 text-white' : 'bg-[#3b3f46] text-white/85'}`}>
                            {floorLabel(i)}
                        </span>
                    </button>
                ))}
            </div>
        )}
        <div className="flex items-center justify-between flex-shrink-0">
            <h3 className="text-sm font-semibold">{t('property:floorPlan.viewer.roomLabels', 'Room Labels')}</h3>
            {labelled.length > 0 && (
                <button
                    type="button"
                    onClick={() => notes.clearFloor(floor)}
                    className="text-xs text-red-300 hover:text-red-200"
                >
                    {t('property:floorPlan.viewer.clearLabels', 'Clear all labels')}
                </button>
            )}
        </div>
        {labelled.length > 0 ? (
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain -mx-1 px-1 space-y-0.5">
                {labelled.map(ann => {
                    const c = roomTypeStyle(ann.roomType);
                    return (
                        <button
                            key={ann.id}
                            type="button"
                            onClick={() => notes.toggleDetail(ann.id)}
                            className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-left transition-colors ${notes.detail === ann.id ? 'bg-white/15' : 'hover:bg-white/10'}`}
                        >
                            <span className={`w-2.5 h-2.5 rounded-full ${c.bg} flex-shrink-0`} />
                            <span className="min-w-0 flex-1">
                                <span className="block text-sm font-medium truncate">{ann.label}</span>
                                {ann.area && <span className="block text-white/50 text-xs">{ann.area} m²</span>}
                            </span>
                        </button>
                    );
                })}
            </div>
        ) : (
            <p className="text-sm text-white/60">
                {t('property:floorPlan.viewer.labelsHint', 'Tap the pin button, then tap a room to add your own label. Labels are saved on this device.')}
            </p>
        )}
    </div>
  );
};

export default PlanLabelsPanel;
