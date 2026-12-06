import React from 'react';
import { useTranslation } from 'react-i18next';
import { LABEL_MAX_LENGTH, type FloorPlanNote } from '../../../domain/floorPlanNotes';
import { roomTypeStyle } from './roomTypeStyles';
import NoteDetailPopover from './NoteDetailPopover';
import type { FloorPlanNotes } from './useFloorPlanNotes';

interface Props {
  ann: FloorPlanNote;
  notes: FloorPlanNotes;
}

/**
 * One room label on the plan: its pin (coloured by room type), the name input while
 * it is named, its name tag, its details and the remove button.
 */
const NotePin: React.FC<Props> = ({ ann, notes }) => {
  const { t } = useTranslation(['property']);
  const cfg = roomTypeStyle(ann.roomType);
  const isEditing = notes.editing === ann.id;
  const isDetailOpen = notes.detail === ann.id;
  return (
    <div
        className="absolute"
        onPointerDown={(e) => e.stopPropagation()}
        onMouseDown={(e) => e.stopPropagation()}
        onTouchStart={(e) => e.stopPropagation()}
        style={{
            left: `${ann.x}%`,
            top: `${ann.y}%`,
            transform: 'translate(-50%, -50%) scale(var(--pin-scale, 1))',
            transformOrigin: 'center',
            pointerEvents: 'auto',
            zIndex: isEditing || isDetailOpen ? 20 : 10,
        }}
    >
        {/* Pin - color-coded by room type */}
        <div className="group relative">
            <div className={`w-5 h-5 ${cfg.bg} rounded-full border-2 border-white shadow-lg flex items-center justify-center cursor-pointer hover:scale-110 transition-transform ${isEditing ? `ring-2 ${cfg.ring} ring-offset-1 ring-offset-transparent` : ''}`}
                onClick={(e) => {
                    e.stopPropagation();
                    if (ann.label.trim()) {
                        notes.toggleDetail(ann.id);
                    } else {
                        notes.setEditing(ann.id);
                    }
                }}
            >
                <div className="w-1.5 h-1.5 bg-white rounded-full" />
            </div>

            {/* Editing input — shown for new annotations */}
            {isEditing && (
                <div className="absolute left-1/2 -translate-x-1/2 bottom-full mb-2 whitespace-nowrap z-10">
                    <input
                        ref={notes.inputRef}
                        type="text"
                        value={ann.label}
                        onChange={(e) => notes.changeLabel(ann.id, e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                                notes.submitLabel(ann.id, true);
                                if (ann.label.trim()) notes.setDetail(ann.id);
                            }
                            if (e.key === 'Escape') { notes.remove(ann.id); }
                        }}
                        onBlur={() => {
                            notes.submitLabel(ann.id, false);
                        }}
                        placeholder={t('property:floorPlan.viewer.roomNamePlaceholder', 'Room name...')}
                        maxLength={LABEL_MAX_LENGTH}
                        className={`px-2 py-1 text-xs bg-white text-neutral-800 rounded-md border-2 outline-none shadow-lg min-w-[100px]`}
                        style={{ borderColor: `var(--pin-color, #f59e0b)` }}
                        autoFocus
                    />
                </div>
            )}

            {/* Label tooltip — color-coded */}
            {!isEditing && ann.label && (
                <div
                    className="absolute left-1/2 -translate-x-1/2 bottom-full mb-1 whitespace-nowrap"
                    onClick={(e) => { e.stopPropagation(); notes.toggleDetail(ann.id); }}
                >
                    <div className={`relative px-2.5 py-1 ${cfg.bg} text-white text-xs font-semibold rounded-md shadow-lg cursor-pointer hover:opacity-90 transition-opacity`}>
                        {ann.label}
                        {ann.area && <span className="ml-1 opacity-80">({ann.area}m²)</span>}
                        {/* Triangle pointer */}
                        <div className={`absolute left-1/2 -translate-x-1/2 top-full w-0 h-0 border-l-4 border-r-4 border-t-4 border-l-transparent border-r-transparent ${cfg.border}`} />
                    </div>
                </div>
            )}

            {/* Detail popover */}
            {isDetailOpen && ann.label && <NoteDetailPopover ann={ann} cfg={cfg} notes={notes} />}

            {/* Remove button on hover */}
            <button
                onClick={(e) => { e.stopPropagation(); notes.remove(ann.id); }}
                className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white rounded-full text-[10px] leading-none flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-sm"
                aria-label={t('property:floorPlan.viewer.removeLabel', 'Remove label')}
            >
                &times;
            </button>
        </div>
    </div>
  );
};

export default NotePin;
