import { useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { roomLabels, type TourRoom, type TourRoomKind } from '../../domain/tourRooms';

const humanize = (kind: string) => kind.charAt(0).toUpperCase() + kind.slice(1).replace(/_/g, ' ');

/** The name of a kind of room, in the reader's language (shared with the listing photo categories). */
export function useRoomKindName(): (kind: TourRoomKind) => string {
  const { t } = useTranslation(['developments', 'property']);
  return useCallback((kind) => t(`property:photos.categories.${kind}`, { defaultValue: humanize(kind) }), [t]);
}

/** What each room of a tour is called, in the reader's language. */
export function useRoomLabels(rooms: readonly TourRoom[]): string[] {
  const { t } = useTranslation('developments');
  const kindName = useRoomKindName();
  return useMemo(() => roomLabels(rooms, kindName, (n) => t('explorer.tour.roomNumber', { n, defaultValue: 'Room {{n}}' })), [rooms, kindName, t]);
}
