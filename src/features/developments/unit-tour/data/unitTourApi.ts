/** The dashboard's calls for a unit's 360° rooms. */
import { apiRequest, uploadRequest } from '@/src/shared/api';
import type { DashboardUnit } from '../../types';
import type { TourRoom, TourRoomKind } from '@/src/features/virtual-tour';

const base = (developmentId: string, unitId: string) => `/dashboard/developments/${developmentId}/units/${unitId}/tour-rooms`;

export const addTourRoom = (developmentId: string, unitId: string, room: { file: File; kind: TourRoomKind }): Promise<{ unit: DashboardUnit }> => {
  const form = new FormData();
  form.append('kind', room.kind);
  form.append('panorama', room.file);
  return uploadRequest(base(developmentId, unitId), form);
};

/** Save every room once, in its order, with its kind, name and place on the plan. */
export const saveTourRooms = (developmentId: string, unitId: string, rooms: readonly TourRoom[]): Promise<{ unit: DashboardUnit }> =>
  apiRequest(base(developmentId, unitId), {
    method: 'PATCH',
    body: { rooms: rooms.map(({ id, kind, name, spot }) => ({ id, kind, ...(name ? { name } : {}), spot: spot ?? null })) },
    requiresAuth: true,
  });

export const deleteTourRoom = (developmentId: string, unitId: string, roomId: string): Promise<{ unit: DashboardUnit }> =>
  apiRequest(`${base(developmentId, unitId)}/${encodeURIComponent(roomId)}`, { method: 'DELETE', requiresAuth: true });
