/** The dashboard's calls for a view's times of day. */
import { apiRequest, uploadRequest } from '@/src/shared/api';
import type { Scene } from '../../types';
import type { SceneLight } from '../domain/timeOfDay';

const base = (developmentId: string, sceneId: string) => `/dashboard/developments/${developmentId}/scenes/${sceneId}`;

/** Say which time of day the view's own picture shows. */
export const setMainLight = (developmentId: string, sceneId: string, light: SceneLight): Promise<{ scene: Scene }> =>
  apiRequest(`${base(developmentId, sceneId)}/light`, { method: 'PATCH', body: { light }, requiresAuth: true });

/** Add the view's picture for `light`, or replace the one it has. */
export const putLightImage = (developmentId: string, sceneId: string, light: SceneLight, file: File): Promise<{ scene: Scene }> => {
  const form = new FormData();
  form.append('image', file);
  return uploadRequest(`${base(developmentId, sceneId)}/lights/${light}`, form, 0, 'PUT');
};

export const deleteLightImage = (developmentId: string, sceneId: string, light: SceneLight): Promise<{ scene: Scene }> =>
  apiRequest(`${base(developmentId, sceneId)}/lights/${light}`, { method: 'DELETE', requiresAuth: true });
