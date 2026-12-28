import { useMutation, useQueryClient } from '@tanstack/react-query';
import { developmentKeys } from '../../../api/developmentKeys';
import type { DashboardUnit } from '../../../types';
import { addTourRoom, deleteTourRoom, saveTourRooms } from '../../data/tourRoomsApi';
import type { TourRoom, TourRoomKind } from '../../domain/tourRooms';

/** Changes to one unit's 360° rooms; `onUnit` gets the unit as the server returned it. */
export function useTourRooms(developmentId: string, unitId: string, onUnit: (unit: DashboardUnit) => void) {
  const qc = useQueryClient();
  const onSuccess = ({ unit }: { unit: DashboardUnit }) => {
    onUnit(unit);
    void qc.invalidateQueries({ queryKey: developmentKeys.unitsAll(developmentId) });
    void qc.invalidateQueries({ queryKey: developmentKeys.public() });
  };
  const add = useMutation({ mutationFn: (room: { file: File; kind: TourRoomKind }) => addTourRoom(developmentId, unitId, room), onSuccess });
  const save = useMutation({ mutationFn: (rooms: readonly TourRoom[]) => saveTourRooms(developmentId, unitId, rooms), onSuccess });
  const remove = useMutation({ mutationFn: (roomId: string) => deleteTourRoom(developmentId, unitId, roomId), onSuccess });

  return { add: add.mutateAsync, save: save.mutateAsync, remove: remove.mutateAsync, saving: save.isPending, removing: remove.isPending };
}
