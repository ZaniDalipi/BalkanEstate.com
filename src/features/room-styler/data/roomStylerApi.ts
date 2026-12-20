/** Room styler endpoints (moved from services/geminiService.ts, requests unchanged). */
import { apiRequest } from '@/src/infrastructure/api';
import type { RoomStyleResponse, RoomStyleUsage } from '../domain/roomStyler';
import { photoOwnerBody, type PhotoOwner } from '../domain/photoOwner';

/**
 * Fetch the current user's room-styler usage + resolved monthly limit.
 * The limit reflects the user's real account status (agency/pro/buyer/free).
 */
export const getRoomStyleUsage = (): Promise<RoomStyleUsage> =>
  apiRequest<RoomStyleUsage>('/ai/room-style/usage', { method: 'GET', requiresAuth: true });

/**
 * Restyle a room photo (by its media CDN URL) into a chosen interior design style.
 * Returns a base64 data URL of the AI-generated image.
 */
export const restyleRoom = (
  imageUrl: string,
  style: string,
  /** What the photo belongs to — required for external (feed) photos. */
  owner?: PhotoOwner,
): Promise<RoomStyleResponse> =>
  apiRequest<RoomStyleResponse>('/ai/restyle-room', {
    method: 'POST',
    body: { imageUrl, style, ...photoOwnerBody(owner) },
    requiresAuth: true,
  });
