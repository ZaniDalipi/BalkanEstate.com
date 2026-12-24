import DevelopmentScene, { type IDevelopmentScene, type IHotspot } from '../../infrastructure/models/DevelopmentScene';
import { deleteImage } from '../../../media';
import { recordDevelopmentAudit, diffFields } from '../developmentAudit';
import { toObjectId, requireObjectId } from '../developmentRefs';
import { ValidationError } from '../developmentService';
import { NotFoundError } from '../developmentListingService';
import { validateHotspots } from './hotspotValidation';
import { type Id, type SceneActor, isBlank, log, parseSortOrder, parseViewDirection, parseViewName } from './sceneShared';

/** 409 { message, code: 'version_conflict', currentVersion }. */
export class SceneVersionConflictError extends Error {
  readonly statusCode = 409;
  readonly code = 'version_conflict';
  constructor(public readonly currentVersion: number) {
    super('This view was changed by someone else. Reload it and try again.');
    this.name = 'SceneVersionConflictError';
  }
}

/** Live-scene lookup, always scoped to the development in the route. */
const liveSceneFilter = (developmentId: Id, sceneId: unknown) => ({
  _id: requireObjectId(sceneId, 'sceneId'),
  developmentId,
  deletedAt: null,
});

const loadScene = async (developmentId: Id, sceneId: unknown) => {
  const scene = await DevelopmentScene.findOne(liveSceneFilter(developmentId, sceneId));
  if (!scene) throw new NotFoundError('Scene not found', { code: 'VIEW_NOT_FOUND' });
  return scene;
};

const listingHexIds = (hotspots: IHotspot[] | undefined): string[] =>
  (hotspots ?? [])
    .filter((h) => h.linkType === 'listing')
    .map((h) => toObjectId(h.linkId)?.toHexString())
    .filter((h): h is string => !!h);

/** Match a draft version, treating a legacy document without one as version 0. */
const draftVersionFilter = (version: number) =>
  version === 0 ? { 'draft.version': { $in: [0, null] } } : { 'draft.version': version };

export const listScenes = (developmentId: Id) =>
  DevelopmentScene.find({ developmentId, deletedAt: null }).sort({ updatedAt: -1 });

export const getScene = (developmentId: Id, sceneId: unknown) => loadScene(developmentId, sceneId);

/** PATCH /scenes/:sceneId — view name, direction, order. */
export const updateSceneMeta = async (
  actor: SceneActor,
  sceneId: unknown,
  body: Record<string, unknown>
): Promise<IDevelopmentScene> => {
  const filter = liveSceneFilter(actor.developmentId, sceneId);
  const viewName = parseViewName(body?.viewName);
  const viewDirection = parseViewDirection(body?.viewDirection);
  const sortOrder = parseSortOrder(body?.sortOrder);

  const before = await DevelopmentScene.findOne(filter);
  if (!before) throw new NotFoundError('Scene not found', { code: 'VIEW_NOT_FOUND' });

  const set: Record<string, unknown> = {};
  const unset: Record<string, 1> = {};
  if (viewName === null) unset.viewName = 1;
  else if (viewName !== undefined) set.viewName = viewName;
  if (viewDirection) set.viewDirection = viewDirection;
  if (sortOrder !== undefined) set.sortOrder = sortOrder;
  if (!Object.keys(set).length && !Object.keys(unset).length) return before;

  const scene = await DevelopmentScene.findOneAndUpdate(
    filter,
    { ...(Object.keys(set).length ? { $set: set } : {}), ...(Object.keys(unset).length ? { $unset: unset } : {}) },
    { new: true, runValidators: true }
  );
  if (!scene) throw new NotFoundError('Scene not found', { code: 'VIEW_NOT_FOUND' });

  const fields = ['viewName', 'viewDirection', 'sortOrder'] as const;
  const pick = (s: IDevelopmentScene) => ({ viewName: s.viewName, viewDirection: s.viewDirection, sortOrder: s.sortOrder });
  const changes = diffFields(pick(before), pick(scene), fields);
  if (Object.keys(changes).length) {
    await recordDevelopmentAudit({
      developmentId: actor.developmentId,
      action: 'scene.update',
      actorId: actor.user._id as Id,
      targetType: 'scene',
      targetId: scene._id as Id,
      metadata: { viewKey: scene.viewKey, changes },
    });
  }
  return scene;
};

/** PATCH /scenes/:sceneId/draft — replace the draft hotspots (optimistic concurrency). */
export const saveDraft = async (
  actor: SceneActor,
  sceneId: unknown,
  body: Record<string, unknown>
): Promise<IDevelopmentScene> => {
  const filter = liveSceneFilter(actor.developmentId, sceneId);
  const rawBase = body?.baseVersion;
  if (!isBlank(rawBase) && (typeof rawBase !== 'number' || !Number.isInteger(rawBase) || rawBase < 0)) {
    throw new ValidationError('baseVersion must be a non-negative integer', { code: 'FIELD_INVALID', field: 'baseVersion' });
  }
  if (!Array.isArray(body?.hotspots)) throw new ValidationError('hotspots must be an array', { code: 'FIELD_INVALID', field: 'hotspots' });

  const scene = await DevelopmentScene.findOne(filter);
  if (!scene) throw new NotFoundError('Scene not found', { code: 'VIEW_NOT_FOUND' });
  const currentVersion = scene.draft?.version ?? 0;
  const expected = isBlank(rawBase) ? currentVersion : (rawBase as number);
  if (expected !== currentVersion) throw new SceneVersionConflictError(currentVersion);

  const hotspots = await validateHotspots(body.hotspots, {
    developmentId: actor.developmentId,
    user: actor.user,
    grandfatheredListingIds: new Set([
      ...listingHexIds(scene.draft?.hotspots),
      ...listingHexIds(scene.published?.hotspots),
    ]),
    mode: 'draft',
  });

  // The version guard makes concurrent saves from the same base serialise:
  // exactly one matches, every other one sees a conflict.
  const updated = await DevelopmentScene.findOneAndUpdate(
    { ...filter, ...draftVersionFilter(expected) },
    { $set: { 'draft.hotspots': hotspots, 'draft.version': expected + 1 } },
    { new: true, runValidators: true }
  );
  if (!updated) {
    const latest = await DevelopmentScene.findOne(filter).select('draft.version').lean();
    if (!latest) throw new NotFoundError('Scene not found', { code: 'VIEW_NOT_FOUND' });
    throw new SceneVersionConflictError(latest.draft?.version ?? 0);
  }

  await recordDevelopmentAudit({
    developmentId: actor.developmentId,
    action: 'scene.draft',
    actorId: actor.user._id as Id,
    targetType: 'scene',
    targetId: updated._id as Id,
    metadata: { viewKey: updated.viewKey, hotspotCount: hotspots.length, version: expected + 1 },
  });
  return updated;
};

/** POST /scenes/:sceneId/publish — re-validate links, then snapshot draft → published. */
export const publishScene = async (actor: SceneActor, sceneId: unknown): Promise<IDevelopmentScene> => {
  const filter = liveSceneFilter(actor.developmentId, sceneId);
  const scene = await DevelopmentScene.findOne(filter);
  if (!scene) throw new NotFoundError('Scene not found', { code: 'VIEW_NOT_FOUND' });

  const draftVersion = scene.draft?.version ?? 0;
  const plain = (scene.toObject().draft?.hotspots ?? []) as unknown[];
  // Linked entities may have been deleted since the draft was saved.
  const hotspots = await validateHotspots(plain, {
    developmentId: actor.developmentId,
    user: actor.user,
    mode: 'publish',
  });

  const publishedAt = new Date();
  const updated = await DevelopmentScene.findOneAndUpdate(
    { ...filter, ...draftVersionFilter(draftVersion) },
    {
      $set: {
        published: { hotspots, publishedAt, version: (scene.published?.version ?? 0) + 1 },
      },
      $inc: { version: 1 },
    },
    { new: true, runValidators: true }
  );
  if (!updated) {
    const latest = await DevelopmentScene.findOne(filter).select('draft.version').lean();
    if (!latest) throw new NotFoundError('Scene not found', { code: 'VIEW_NOT_FOUND' });
    throw new SceneVersionConflictError(latest.draft?.version ?? 0);
  }

  await recordDevelopmentAudit({
    developmentId: actor.developmentId,
    action: 'scene.publish',
    actorId: actor.user._id as Id,
    targetType: 'scene',
    targetId: updated._id as Id,
    metadata: {
      viewKey: updated.viewKey,
      hotspotCount: hotspots.length,
      draftVersion,
      publishedVersion: updated.published?.version,
    },
  });
  return updated;
};

/** POST /scenes/:sceneId/unpublish — visitors stop seeing the view. */
export const unpublishScene = async (actor: SceneActor, sceneId: unknown): Promise<IDevelopmentScene> => {
  const updated = await DevelopmentScene.findOneAndUpdate(
    liveSceneFilter(actor.developmentId, sceneId),
    { $unset: { published: 1 }, $inc: { version: 1 } },
    { new: true }
  );
  if (!updated) throw new NotFoundError('Scene not found', { code: 'VIEW_NOT_FOUND' });
  await recordDevelopmentAudit({
    developmentId: actor.developmentId,
    action: 'scene.unpublish',
    actorId: actor.user._id as Id,
    targetType: 'scene',
    targetId: updated._id as Id,
    metadata: { viewKey: updated.viewKey },
  });
  return updated;
};

/**
 * DELETE /scenes/:sceneId — soft delete (frees the viewKey: the unique index
 * only covers live scenes), then remove the image best-effort.
 */
export const deleteScene = async (actor: SceneActor, sceneId: unknown): Promise<void> => {
  const scene = await DevelopmentScene.findOneAndUpdate(
    liveSceneFilter(actor.developmentId, sceneId),
    { $set: { deletedAt: new Date() } },
    { new: true }
  );
  if (!scene) throw new NotFoundError('Scene not found', { code: 'VIEW_NOT_FOUND' });
  if (scene.imagePublicId) {
    try {
      await deleteImage(scene.imagePublicId);
    } catch (err) {
      log.warn('Could not delete scene image on delete:', err);
    }
  }
  await recordDevelopmentAudit({
    developmentId: actor.developmentId,
    action: 'scene.delete',
    actorId: actor.user._id as Id,
    targetType: 'scene',
    targetId: scene._id as Id,
    metadata: { viewKey: scene.viewKey, targetType: scene.targetType, wasPublished: !!scene.published },
  });
};
