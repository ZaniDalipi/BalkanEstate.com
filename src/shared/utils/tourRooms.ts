import type { TourRoom } from '@/src/shared/types/property.types';

/**
 * A listing's 360° rooms as they are saved: which picture, which room it is
 * and where it stands. The server knows the picture's address and size itself.
 */
export const tourRoomsPayload = (rooms: readonly TourRoom[]) =>
  rooms
    .filter((r) => r.publicId)
    .map(({ publicId, kind, name, spot }) => ({ publicId, kind, ...(name ? { name } : {}), ...(spot ? { spot } : {}) }));
