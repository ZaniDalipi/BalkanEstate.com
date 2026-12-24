/** Building pictures with clickable areas: editing, checking and showing them. */
export {
  MAX_HOTSPOT_ID_LENGTH,
  MAX_HOTSPOT_LABEL_LENGTH,
  type HotspotIssueCode,
  type HotspotIssue,
  HotspotValidationError,
  validateHotspots,
} from './scenes/hotspotValidation';
export {
  type PublicListingSummary,
  type PublicHotspot,
  toListingSummary,
  type PublicSceneView,
  type PublicSceneLegacy,
  listPublicViews,
  getPublishedScene,
} from './scenes/publicScenes';
export {
  SceneVersionConflictError,
  listScenes,
  getScene,
  updateSceneMeta,
  saveDraft,
  publishScene,
  unpublishScene,
  deleteScene,
} from './scenes/sceneEditing';
export {
  ASPECT_CHANGE_THRESHOLD,
  ViewKeyTakenError,
  type UpsertSceneImageInput,
  upsertSceneImage,
} from './scenes/sceneImage';
export { MAX_VIEW_NAME_LENGTH, MAX_SORT_ORDER, type SceneActor } from './scenes/sceneShared';
