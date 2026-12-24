import React from 'react';
import { useTranslation } from 'react-i18next';
import { XMarkIcon } from '@/src/shared/icons';
import { NOTES_MAX_LENGTH, ROOM_TYPES, type FloorPlanNote, type RoomType } from '../../../domain/floorPlanNotes';
import { useRoomTypeLabel } from './roomTypeStyles';
import type { FloorPlanNotes } from './useFloorPlanNotes';

interface Props {
  ann: FloorPlanNote;
  cfg: { bg: string };
  notes: FloorPlanNotes;
}

/** A label's details under its pin: room type, area, notes, rename and delete. */
const NoteDetailPopover: React.FC<Props> = ({ ann, cfg, notes }) => {
  const { t } = useTranslation(['property', 'common']);
  const getRoomLabel = useRoomTypeLabel();
  return (
    <div
        className="absolute left-1/2 -translate-x-1/2 top-full mt-3 z-30"
        onClick={(e) => e.stopPropagation()}
    >
        <div className="bg-white rounded-xl shadow-lg border border-neutral-200 w-56 overflow-hidden">
            {/* Header */}
            <div className={`${cfg.bg} px-3 py-2 flex items-center justify-between`}>
                <span className="text-white text-xs font-bold truncate">{ann.label}</span>
                <button
                    onClick={(e) => { e.stopPropagation(); notes.closeDetail(); }}
                    className="text-white/80 hover:text-white ml-2 flex-shrink-0"
                    aria-label={t('property:floorPlan.viewer.closeDetails', 'Close details')}
                >
                    <XMarkIcon className="w-3.5 h-3.5" />
                </button>
            </div>

            <div className="p-3 space-y-2.5">
                {/* Room type selector */}
                <div>
                    <label className="block text-[10px] font-semibold text-neutral-500 uppercase tracking-wide mb-1">{t('property:floorPlan.viewer.roomType', 'Room Type')}</label>
                    <select
                        value={ann.roomType}
                        onChange={(e) => notes.changeRoomType(ann.id, e.target.value as RoomType)}
                        className="w-full text-xs px-2 py-1.5 border border-neutral-200 rounded-md bg-white focus:outline-none focus:ring-1 focus:ring-neutral-300"
                    >
                        {ROOM_TYPES.map(type => (
                            <option key={type} value={type}>
                                {getRoomLabel(type)}
                            </option>
                        ))}
                    </select>
                </div>

                {/* Area input */}
                <div>
                    <label className="block text-[10px] font-semibold text-neutral-500 uppercase tracking-wide mb-1">{t('property:floorPlan.viewer.area', 'Area (m²)')}</label>
                    <input
                        type="text"
                        inputMode="decimal"
                        value={ann.area}
                        onChange={(e) => notes.changeArea(ann.id, e.target.value)}
                        placeholder={t('property:floorPlan.viewer.areaPlaceholder', 'e.g. 25')}
                        className="w-full text-xs px-2 py-1.5 border border-neutral-200 rounded-md focus:outline-none focus:ring-1 focus:ring-neutral-300"
                    />
                </div>

                {/* Notes */}
                <div>
                    <label className="block text-[10px] font-semibold text-neutral-500 uppercase tracking-wide mb-1">
                        {t('property:floorPlan.viewer.notes', 'Notes')}
                        <span className="text-neutral-400 ml-1 normal-case">({ann.notes.length}/{NOTES_MAX_LENGTH})</span>
                    </label>
                    <textarea
                        value={ann.notes}
                        onChange={(e) => notes.changeNotes(ann.id, e.target.value)}
                        placeholder={t('property:floorPlan.viewer.notesPlaceholder', 'Window facing south, built-in closet...')}
                        rows={2}
                        maxLength={NOTES_MAX_LENGTH}
                        className="w-full text-xs px-2 py-1.5 border border-neutral-200 rounded-md resize-none focus:outline-none focus:ring-1 focus:ring-neutral-300"
                    />
                </div>

                {/* Edit label / Delete */}
                <div className="flex items-center gap-2 pt-1 border-t border-neutral-100">
                    <button
                        onClick={(e) => {
                            e.stopPropagation();
                            notes.rename(ann.id);
                        }}
                        className="flex-1 text-[11px] text-neutral-600 hover:text-neutral-800 font-medium py-1 rounded hover:bg-neutral-50 transition-colors"
                    >
                        {t('property:floorPlan.viewer.rename', 'Rename')}
                    </button>
                    <div className="w-px h-4 bg-neutral-200" />
                    <button
                        onClick={(e) => { e.stopPropagation(); notes.remove(ann.id); }}
                        className="flex-1 text-[11px] text-red-500 hover:text-red-700 font-medium py-1 rounded hover:bg-red-50 transition-colors"
                    >
                        {t('common:delete', 'Delete')}
                    </button>
                </div>
            </div>

            {/* Arrow pointing up */}
            <div className="absolute left-1/2 -translate-x-1/2 -top-1.5 w-3 h-3 bg-white border-l border-t border-neutral-200 rotate-45" />
        </div>
    </div>
  );
};

export default NoteDetailPopover;
