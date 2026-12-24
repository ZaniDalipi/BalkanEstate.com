import mongoose from 'mongoose';
import DevelopmentScene, { type IDevelopmentScene } from '../../infrastructure/models/DevelopmentScene';
import DevelopmentBuilding from '../../infrastructure/models/DevelopmentBuilding';
import DevelopmentFloor from '../../infrastructure/models/DevelopmentFloor';
import { uploadImage, deleteImage, isMediaStorageConfigured } from '../../../media';
import { SCENE_TARGET_TYPES, SCENE_VIEW_KEY_PATTERN, DEFAULT_SCENE_VIEW_KEY, roleHasPermission, type SceneTargetType } from '../../domain/developments';
import { recordDevelopmentAudit } from '../developmentAudit';
import { requireObjectId, requireRefInDevelopment } from '../developmentRefs';
import { ValidationError } from '../developmentService';
import { AuthorizationError, NotFoundError } from '../developmentListingService';
import { type Id, type SceneActor, isBlank, isSceneTarget, log, parseSortOrder, parseViewDirection, parseViewName } from './sceneShared';

// the model's bound
/** Relative aspect-ratio change above which a replacement image may misalign regions. */
export const ASPECT_CHANGE_THRESHOLD = 0.01;

/** 409 when another live view of the same target already uses a viewKey. */
export class ViewKeyTakenError extends Error {
  readonly statusCode = 409;
  readonly code = 'view_key_taken';
  constructor(viewKey: string) {
    super(`A view with key "${viewKey}" already exists for this target`);
    this.name = 'ViewKeyTakenError';
  }
}

/** 500 when no media storage is configured (kept from the original controller). */
class MediaNotConfiguredError extends Error {
  readonly statusCode = 500;
  constructor() {
    super('Image upload service not configured');
  }
}

const isDuplicateKey = (error: unknown): boolean =>
  !!error && typeof error === 'object' && (error as { code?: unknown }).code === 11000;

const parseViewKey = (raw: unknown): string => {
  if (isBlank(raw)) return DEFAULT_SCENE_VIEW_KEY;
  const key = typeof raw === 'string' ? raw.trim().toLowerCase() : '';
  if (!SCENE_VIEW_KEY_PATTERN.test(key)) {
    throw new ValidationError('viewKey must be 1–40 lowercase letters, digits or hyphens, starting with a letter or digit', {
      code: 'FIELD_INVALID',
      field: 'viewKey',
    });
  }
  return key;
};

const parseBool = (raw: unknown): boolean => raw === true || raw === 'true' || raw === '1';

const aspectChangedBetween = (oldW: number, oldH: number, newW: number, newH: number): boolean => {
  if (!oldW || !oldH || !newW || !newH) return false;
  const oldAspect = oldW / oldH;
  return Math.abs(oldAspect - newW / newH) / oldAspect > ASPECT_CHANGE_THRESHOLD;
};

/**
 * Resolve the (targetType, targetId) a scene belongs to, proving the target is
 * a live part of this development. A development-level view's target is the
 * development itself; any other id there is a 404.
 */
const resolveTargetInDevelopment = async (
  developmentId: Id,
  targetType: unknown,
  rawTargetId: unknown
): Promise<{ targetType: SceneTargetType; targetId: Id }> => {
  if (!isSceneTarget(targetType)) {
    throw new ValidationError(`targetType must be one of: ${SCENE_TARGET_TYPES.join(', ')}`, { code: 'FIELD_INVALID', field: 'targetType' });
  }
  if (targetType === 'development') {
    if (!isBlank(rawTargetId)) {
      const id = requireObjectId(rawTargetId, 'targetId');
      if (!id.equals(developmentId)) throw new NotFoundError('targetId not found in this development', { code: 'REF_NOT_FOUND', field: 'targetId' });
    }
    return { targetType, targetId: developmentId };
  }
  const model = (targetType === 'building' ? DevelopmentBuilding : DevelopmentFloor) as mongoose.Model<unknown>;
  const doc = await requireRefInDevelopment(model, rawTargetId, developmentId, 'targetId');
  return { targetType, targetId: doc._id as Id };
};

export interface UpsertSceneImageInput {
  file?: { buffer: Buffer } | null;
  body: Record<string, unknown>;
}

/**
 * POST /scenes — upload or replace the image of the view (target, viewKey).
 * A new viewKey creates a view; an existing one replaces its image in place.
 */
export const upsertSceneImage = async (
  actor: SceneActor,
  input: UpsertSceneImageInput
): Promise<{ scene: IDevelopmentScene; aspectChanged: boolean; created: boolean }> => {
  // The route enforces scene.edit; uploading media is its own permission.
  if (actor.role && !roleHasPermission(actor.role, 'media.upload')) {
    throw new AuthorizationError('You do not have permission to upload media for this development', { code: 'FORBIDDEN' });
  }
  if (!input.file) throw new ValidationError('No file uploaded', { code: 'NO_IMAGES' });
  const body = input.body ?? {};
  const viewKey = parseViewKey(body.viewKey);
  const viewName = parseViewName(body.viewName);
  const viewDirection = parseViewDirection(body.viewDirection);
  const sortOrder = parseSortOrder(body.sortOrder);
  const clearHotspots = parseBool(body.clearHotspots);
  const { targetType, targetId } = await resolveTargetInDevelopment(
    actor.developmentId,
    body.targetType,
    body.targetId
  );
  if (!isMediaStorageConfigured()) throw new MediaNotConfiguredError();

  const uploaded = await uploadImage(input.file.buffer, {
    userId: String(actor.user._id),
    developmentId: String(actor.developmentId),
    developmentName: actor.developmentName,
    type: 'development-scene',
    maxWidth: 2560,
    maxHeight: 2560,
    preserveQuality: true,
  });
  const discardUpload = async () => {
    try {
      await deleteImage(uploaded.publicId);
    } catch (err) {
      log.warn('Could not delete orphaned scene image:', err);
    }
  };

  const key = { developmentId: actor.developmentId, targetType, targetId, viewKey, deletedAt: null };
  try {
    const existing = await DevelopmentScene.findOne(key);
    if (existing) {
      const aspectChanged = aspectChangedBetween(
        existing.imageWidth,
        existing.imageHeight,
        uploaded.width,
        uploaded.height
      );
      const oldPublicId = existing.imagePublicId;
      const set: Record<string, unknown> = {
        imageUrl: uploaded.url,
        imagePublicId: uploaded.publicId,
        imageWidth: uploaded.width,
        imageHeight: uploaded.height,
      };
      const unset: Record<string, 1> = {};
      if (viewName === null) unset.viewName = 1;
      else if (viewName !== undefined) set.viewName = viewName;
      if (viewDirection) set.viewDirection = viewDirection;
      if (sortOrder !== undefined) set.sortOrder = sortOrder;
      const update: mongoose.UpdateQuery<IDevelopmentScene> = { $set: set, $inc: { version: 1 } };
      if (clearHotspots) {
        set['draft.hotspots'] = [];
        (update.$inc as Record<string, number>)['draft.version'] = 1;
      }
      if (Object.keys(unset).length) update.$unset = unset;
      const scene = await DevelopmentScene.findOneAndUpdate({ _id: existing._id, ...key }, update, {
        new: true,
        runValidators: true,
      });
      if (!scene) throw new NotFoundError('Scene not found', { code: 'VIEW_NOT_FOUND' });
      if (oldPublicId && oldPublicId !== uploaded.publicId) {
        try {
          await deleteImage(oldPublicId);
        } catch (err) {
          log.warn('Could not delete old scene image:', err);
        }
      }
      await recordDevelopmentAudit({
        developmentId: actor.developmentId,
        action: 'scene.upload',
        actorId: actor.user._id as Id,
        targetType: 'scene',
        targetId: scene._id as Id,
        metadata: { viewKey, targetType, replaced: true, aspectChanged, clearHotspots },
      });
      return { scene, aspectChanged, created: false };
    }

    let scene: IDevelopmentScene;
    try {
      scene = await DevelopmentScene.create({
        developmentId: actor.developmentId,
        targetType,
        targetId,
        viewKey,
        ...(viewName ? { viewName } : {}),
        ...(viewDirection ? { viewDirection } : {}),
        ...(sortOrder !== undefined ? { sortOrder } : {}),
        imageUrl: uploaded.url,
        imagePublicId: uploaded.publicId,
        imageWidth: uploaded.width,
        imageHeight: uploaded.height,
        draft: { hotspots: [], version: 0 },
      });
    } catch (error) {
      // Lost a race with a concurrent upload of the same new view
      // (scene_per_target_view_unique).
      if (isDuplicateKey(error)) throw new ViewKeyTakenError(viewKey);
      throw error;
    }
    await recordDevelopmentAudit({
      developmentId: actor.developmentId,
      action: 'scene.upload',
      actorId: actor.user._id as Id,
      targetType: 'scene',
      targetId: scene._id as Id,
      metadata: { viewKey, targetType, replaced: false },
    });
    return { scene, aspectChanged: false, created: true };
  } catch (error) {
    await discardUpload();
    throw error;
  }
};
