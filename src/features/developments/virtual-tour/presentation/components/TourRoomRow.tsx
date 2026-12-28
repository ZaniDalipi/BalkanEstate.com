import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowDown, ArrowUp, MapPin, Trash2 } from 'lucide-react';
import { optimizeImageUrl } from '@/config/mediaConfig';
import { MAX_ROOM_NAME, TOUR_ROOM_KINDS, type TourRoom, type TourRoomKind } from '../../domain/tourRooms';
import { useRoomKindName } from '../hooks/useRoomLabels';

interface TourRoomRowProps {
  room: TourRoom;
  /** What visitors see it called. */
  label: string;
  first: boolean;
  last: boolean;
  canEdit: boolean;
  canRemove: boolean;
  disabled: boolean;
  onChange: (patch: { kind?: TourRoomKind; name?: string }) => void;
  onMove: (step: -1 | 1) => void;
  onRemove: () => void;
}

const FIELD = 'min-h-[44px] w-full min-w-0 rounded-lg border border-slate-300 bg-white px-2 text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:bg-slate-100';
const ICON = 'inline-flex h-11 w-11 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-30';

/** One room of the tour in the unit editor: which room it is, its own name if it has one, and its place in the order. */
export const TourRoomRow: React.FC<TourRoomRowProps> = ({ room, label, first, last, canEdit, canRemove, disabled, onChange, onMove, onRemove }) => {
  const { t } = useTranslation('developments');
  const kindName = useRoomKindName();
  const [name, setName] = useState(room.name ?? '');
  useEffect(() => setName(room.name ?? ''), [room.name]);
  const saveName = () => name.trim() !== (room.name ?? '') && onChange({ name: name.trim() });

  return (
    <li className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 p-2 sm:flex-nowrap">
      <div className="relative h-14 w-28 shrink-0 overflow-hidden rounded-lg bg-slate-100">
        <img src={optimizeImageUrl(room.url, { width: 320 }) || room.url} alt="" loading="lazy" className="h-full w-full object-cover" />
        {room.spot && (
          <span title={t('inventory.tourRooms.onPlan', 'On the floor plan')} className="absolute bottom-1 right-1 flex h-5 w-5 items-center justify-center rounded-full bg-blue-600 text-white">
            <MapPin className="h-3 w-3" aria-hidden="true" />
            <span className="sr-only">{t('inventory.tourRooms.onPlan', 'On the floor plan')}</span>
          </span>
        )}
      </div>
      <div className="grid min-w-[11rem] flex-1 gap-2 min-[480px]:grid-cols-2">
        <select value={room.kind} disabled={!canEdit || disabled} onChange={(e) => onChange({ kind: e.target.value as TourRoomKind })} aria-label={t('inventory.tourRooms.kind', { room: label, defaultValue: 'Which room: {{room}}' })} className={FIELD}>
          {TOUR_ROOM_KINDS.map((k) => (
            <option key={k} value={k}>{kindName(k)}</option>
          ))}
        </select>
        <input
          value={name}
          maxLength={MAX_ROOM_NAME}
          disabled={!canEdit || disabled}
          onChange={(e) => setName(e.target.value)}
          onBlur={saveName}
          onKeyDown={(e) => {
            if (e.key !== 'Enter') return;
            // Not the unit form around it.
            e.preventDefault();
            saveName();
          }}
          placeholder={t('inventory.tourRooms.namePlaceholder', 'Own name (optional)')}
          aria-label={t('inventory.tourRooms.name', { room: label, defaultValue: 'Own name for: {{room}}' })}
          className={FIELD}
        />
      </div>
      <div className="ml-auto flex shrink-0">
        {canEdit && (
          <>
            <button type="button" className={ICON} disabled={first || disabled} onClick={() => onMove(-1)} aria-label={t('inventory.tourRooms.up', { room: label, defaultValue: 'Move up: {{room}}' })}>
              <ArrowUp className="h-4 w-4" aria-hidden="true" />
            </button>
            <button type="button" className={ICON} disabled={last || disabled} onClick={() => onMove(1)} aria-label={t('inventory.tourRooms.down', { room: label, defaultValue: 'Move down: {{room}}' })}>
              <ArrowDown className="h-4 w-4" aria-hidden="true" />
            </button>
          </>
        )}
        {canRemove && (
          <button type="button" className={`${ICON} text-red-600`} disabled={disabled} onClick={onRemove} aria-label={t('inventory.tourRooms.remove', { room: label, defaultValue: 'Remove: {{room}}' })}>
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>
    </li>
  );
};
