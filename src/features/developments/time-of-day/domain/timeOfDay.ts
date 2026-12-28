/**
 * Times of day of a building view: the same shot in daylight, at golden hour,
 * at blue hour and at night with the lights on. The day is a line from 0
 * (daylight) to 3 (night); each picture sits at its own place on it and the
 * pictures between two places are a mix of both. Pure rules only.
 */

/** In the order the day goes; mirrors the backend's modules/sceneLights. */
export const SCENE_LIGHTS = ['day', 'golden', 'dusk', 'night'] as const;
export type SceneLight = (typeof SCENE_LIGHTS)[number];
export const DEFAULT_SCENE_LIGHT: SceneLight = 'day';

/** English names, next to their translation keys `explorer.time.<light>`. */
export const LIGHT_NAMES: Record<SceneLight, string> = {
  day: 'Daylight',
  golden: 'Golden hour',
  dusk: 'Blue hour',
  night: 'Night',
};

/** A view as visitors get it: what its own picture shows, and its other times of day. */
export interface LitView {
  imageUrl: string;
  light?: SceneLight;
  lights?: ReadonlyArray<{ light: SceneLight; imageUrl: string }>;
}

export interface LightStop {
  light: SceneLight;
  url: string;
  /** Its place on the line of the day. */
  at: number;
  /** The view's own picture. */
  main: boolean;
}

export const lightPosition = (light: SceneLight): number => SCENE_LIGHTS.indexOf(light);

/** The view's pictures along the day. `failed` pictures (could not be loaded) are left out. */
export const lightStops = (view: LitView | undefined, failed?: ReadonlySet<string>): LightStop[] => {
  if (!view) return [];
  const main = view.light ?? DEFAULT_SCENE_LIGHT;
  const stops: LightStop[] = [{ light: main, url: view.imageUrl, at: lightPosition(main), main: true }];
  for (const l of view.lights ?? []) {
    if (failed?.has(l.imageUrl) || stops.some((s) => s.light === l.light)) continue;
    stops.push({ light: l.light, url: l.imageUrl, at: lightPosition(l.light), main: false });
  }
  return stops.filter((s) => s.at >= 0).sort((a, b) => a.at - b.at);
};

/**
 * How strongly picture `index` covers the ones under it at `time`: nothing
 * until the previous picture's place, everything from its own on. The first
 * one always lies fully at the bottom.
 */
export const stopOpacity = (stops: readonly LightStop[], index: number, time: number): number => {
  if (index === 0) return 1;
  const from = stops[index - 1].at;
  return Math.min(1, Math.max(0, (time - from) / (stops[index].at - from)));
};

export const clampTime = (stops: readonly LightStop[], time: number): number =>
  stops.length ? Math.min(stops[stops.length - 1].at, Math.max(stops[0].at, time)) : time;

/** The picture closest to `time`: what the slider says it is showing. */
export const nearestStop = (stops: readonly LightStop[], time: number): LightStop | undefined =>
  stops.reduce<LightStop | undefined>((best, s) => (!best || Math.abs(s.at - time) < Math.abs(best.at - time) ? s : best), undefined);

/** One picture earlier or later (the arrow keys). */
export const stepStop = (stops: readonly LightStop[], time: number, step: -1 | 1): LightStop | undefined => {
  const ahead = stops.filter((s) => (step > 0 ? s.at > time + 0.01 : s.at < time - 0.01));
  return step > 0 ? ahead[0] : ahead[ahead.length - 1];
};

/** Seconds the light takes for one step of the day, and how long it rests at each end. */
const SECONDS_PER_STEP = 1.1;
const REST_SECONDS = 1.2;

/**
 * The day passing once from `time`: on to the latest picture, back to the
 * earliest, and round to where it began, resting at both ends. Keyframes with
 * their moments (0–1), as framer-motion takes them.
 */
export const dayPassing = (stops: readonly LightStop[], time: number): { values: number[]; times: number[]; duration: number } | null => {
  if (stops.length < 2) return null;
  const first = stops[0].at;
  const last = stops[stops.length - 1].at;
  const start = clampTime(stops, time);
  const values = [start, last, last, first, first, start];
  const seconds = values.slice(1).map((v, i) => (v === values[i] && i % 2 === 1 ? REST_SECONDS : Math.abs(v - values[i]) * SECONDS_PER_STEP));
  const duration = seconds.reduce((a, b) => a + b, 0);
  let passed = 0;
  return { values, times: [0, ...seconds.map((s) => (passed += s) / duration)], duration };
};

/** The largest relative difference in shape at which two pictures still lie on each other (as the server checks). */
const SHAPE_TOLERANCE = 0.01;

export interface PictureSize {
  width: number;
  height: number;
}

/** Whether a picture has the main picture's shape, so the regions drawn on the building stay on it. */
export const sameShape = (main: PictureSize, other: PictureSize): boolean => {
  if (!main.width || !main.height || !other.width || !other.height) return true;
  const ratio = main.width / main.height;
  return Math.abs(ratio - other.width / other.height) / ratio <= SHAPE_TOLERANCE;
};
