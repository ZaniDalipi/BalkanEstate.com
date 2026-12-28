/**
 * Times of day of a building view: the same shot in daylight, at golden hour,
 * at blue hour and at night with the lights on. The view's own picture is one
 * of them; the others are kept beside it and visitors slide between them.
 * Pure rules only.
 */

/** In the order the day goes. */
export const SCENE_LIGHTS = ['day', 'golden', 'dusk', 'night'] as const;
export type SceneLight = (typeof SCENE_LIGHTS)[number];
export const DEFAULT_SCENE_LIGHT: SceneLight = 'day';

/** Relative change of shape above which a picture no longer lies on the regions drawn over another. */
export const ASPECT_CHANGE_THRESHOLD = 0.01;

export interface SceneLightImage {
  light: SceneLight;
  url: string;
  publicId?: string;
  width: number;
  height: number;
}

export interface PublicSceneLight {
  light: SceneLight;
  imageUrl: string;
}

export const isSceneLight = (value: unknown): value is SceneLight =>
  typeof value === 'string' && (SCENE_LIGHTS as readonly string[]).includes(value);

/** False when either size is unknown: there is nothing to compare. */
export const aspectChangedBetween = (oldW: number, oldH: number, newW: number, newH: number): boolean => {
  if (!oldW || !oldH || !newW || !newH) return false;
  const oldAspect = oldW / oldH;
  return Math.abs(oldAspect - newW / newH) / oldAspect > ASPECT_CHANGE_THRESHOLD;
};

export interface LitScene {
  imageWidth: number;
  imageHeight: number;
  light?: SceneLight;
  lightImages?: SceneLightImage[];
}

/**
 * What visitors get: the other times of day whose picture still has the main
 * picture's shape (the main one may have been replaced since), in day order.
 * Nothing at all when there is none, so a plain view stays as it was.
 */
export const publicLights = (scene: LitScene): { light: SceneLight; lights: PublicSceneLight[] } | Record<string, never> => {
  const main = scene.light ?? DEFAULT_SCENE_LIGHT;
  const lights = [...(scene.lightImages ?? [])]
    .filter((l) => isSceneLight(l.light) && l.light !== main && !aspectChangedBetween(scene.imageWidth, scene.imageHeight, l.width, l.height))
    .sort((a, b) => SCENE_LIGHTS.indexOf(a.light) - SCENE_LIGHTS.indexOf(b.light))
    .map((l) => ({ light: l.light, imageUrl: l.url }));
  return lights.length ? { light: main, lights } : {};
};
