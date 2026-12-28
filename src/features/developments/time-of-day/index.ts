/** Times of day of a building view: visitors slide from daylight to night with the lights on. */
export type { SceneLight } from './domain/timeOfDay';
export { useTimeOfDay, type TimeOfDay } from './presentation/hooks/useTimeOfDay';
export { LightLayers, type LightLayersProps } from './presentation/components/LightLayers';
export { TimeOfDaySlider } from './presentation/components/TimeOfDaySlider';
