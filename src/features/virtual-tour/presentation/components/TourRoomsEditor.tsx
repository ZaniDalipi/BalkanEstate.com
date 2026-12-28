import React, { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useConfirmation } from '@/src/shared/hooks/useConfirmation';
import { cn } from '@/src/lib/utils';
import { Shimmer } from '@/src/shared/components/Shimmer';
import { MAX_TOUR_ROOMS, type TourRoom, type TourRoomKind } from '../../domain/tourRooms';
import { useRoomLabels } from '../hooks/useRoomLabels';
import { useRoomUpload } from '../hooks/useRoomUpload';
import { useTourProblemText } from '../hooks/useTourProblemText';
import { AddPanoramas } from './AddPanoramas';
import { TourRoomRow } from './TourRoomRow';

/** What the part below the list (placing the rooms on the plan) gets to work with. */
export interface TourRoomsActions {
  busy: boolean;
  /** Save all rooms; what goes wrong is said by the editor. */
  save: (rooms: TourRoom[]) => void;
}

interface TourRoomsEditorProps {
  rooms: TourRoom[];
  /** Upload one checked picture and add it as a room. */
  onAdd: (room: { file: File; kind: TourRoomKind }) => Promise<unknown>;
  /** Every room once, as it now is. */
  onSave: (rooms: TourRoom[]) => Promise<unknown>;
  onRemove: (roomId: string) => Promise<unknown>;
  /** A change is on its way to the server. */
  saving?: boolean;
  canEdit?: boolean;
  canRemove?: boolean;
  /** Which pictures to add and what visitors do with them. */
  help: string;
  /** What went wrong elsewhere (uploading the floor plan). */
  problem?: string | null;
  /** A server refusal in words, where the page knows more of them than the tour does. */
  errorText?: (err: unknown) => string;
  children?: (actions: TourRoomsActions) => React.ReactNode;
}

/**
 * "360° rooms": upload one panorama per room, say which room it is and put
 * them in walking order. Where they are kept is up to the page around it.
 */
export const TourRoomsEditor: React.FC<TourRoomsEditorProps> = ({ rooms, onAdd, onSave, onRemove, saving = false, canEdit = true, canRemove = true, help, problem, errorText, children }) => {
  const { t } = useTranslation('virtualTour');
  const id = useId();
  const tourText = useTourProblemText();
  const textOf = errorText ?? tourText.forError;
  const { confirm } = useConfirmation();
  const labels = useRoomLabels(rooms);
  const { progress, problems, upload } = useRoomUpload(rooms.length, onAdd, textOf);
  const [error, setError] = useState<string | null>(null);
  const busy = saving || !!progress;

  const run = (action: () => Promise<unknown>) => {
    setError(null);
    return action().catch((err: unknown) => setError(textOf(err)));
  };
  const save = (next: TourRoom[]) => void run(() => onSave(next));
  const move = (index: number, step: -1 | 1) => {
    const next = [...rooms];
    [next[index], next[index + step]] = [next[index + step], next[index]];
    save(next);
  };
  const askRemove = async (room: TourRoom, label: string) => {
    const ok = await confirm({
      title: t('editor.removeTitle', 'Remove this room?'),
      message: t('editor.removeMessage', { room: label, defaultValue: '“{{room}}” is taken out of the 360° tour and its picture is deleted.' }),
      confirmLabel: t('editor.removeConfirm', 'Remove room'),
      cancelLabel: t('editor.cancel', 'Cancel'),
      type: 'danger',
    });
    if (ok) await run(() => onRemove(room.id));
  };

  return (
    <section aria-labelledby={`${id}-heading`} aria-busy={busy} className="rounded-xl border border-slate-200 bg-white p-3">
      <div className="mb-1 flex flex-wrap items-baseline justify-between gap-2">
        <h3 id={`${id}-heading`} className="text-sm font-semibold text-slate-900">{t('editor.title', '360° rooms')}</h3>
        <p className="text-xs text-slate-500">{t('editor.count', { n: rooms.length, max: MAX_TOUR_ROOMS, defaultValue: '{{n}} of {{max}}' })}</p>
      </div>
      <p className="mb-3 text-xs leading-relaxed text-slate-500">{help}</p>
      <ul className={cn('space-y-2', saving && 'opacity-70')}>
        {rooms.map((r, i) => (
          <TourRoomRow
            key={r.id}
            room={r}
            label={labels[i]}
            first={i === 0}
            last={i === rooms.length - 1}
            canEdit={canEdit}
            canRemove={canRemove}
            disabled={busy}
            onChange={(patch) => save(rooms.map((o, n) => (n === i ? { ...o, ...patch } : o)))}
            onMove={(step) => move(i, step)}
            onRemove={() => void askRemove(r, labels[i])}
          />
        ))}
        {progress && (
          <li>
            <Shimmer className="h-[4.5rem] w-full rounded-xl" />
          </li>
        )}
      </ul>
      {canEdit && <AddPanoramas disabled={busy || rooms.length >= MAX_TOUR_ROOMS} progress={progress} onFiles={(files) => void upload(files)} />}
      {[...problems, error, problem].map((text) => text && <p key={text} role="alert" className="mt-2 text-sm text-red-600">{text}</p>)}
      {canEdit && rooms.length > 0 && children?.({ busy, save })}
    </section>
  );
};
