import mongoose from 'mongoose';
import DevelopmentUnit from '../../infrastructure/models/DevelopmentUnit';
import { IDevelopment } from '../../infrastructure/models/Development';
import { createLogger } from '../../../../infrastructure/logging/logger';
import { uploadImage, deleteImage, isMediaStorageConfigured } from '../../../media';
import { ValidationError } from '../developmentService';
import { NotFoundError } from '../developmentListingService';
import { requireRefInDevelopment } from '../developmentRefs';
import { recordDevelopmentAudit } from '../developmentAudit';
import { assertUnitPhotoSpots } from '../unitPhotoSpots';
import { isGalleryPermutation } from '../residenceGallery';
import { type Id, LIVE, toDashboardUnit } from './unitAdminShared';
import { type DashboardUnitJSON } from './unitList';

const log = createLogger('UnitAdminService');

export class StorageNotConfiguredError extends Error {
  readonly statusCode = 503;
  readonly code = 'STORAGE_NOT_CONFIGURED';
  constructor() {
    super('Image upload service not configured');
    this.name = 'StorageNotConfiguredError';
  }
}

export const setUnitFloorplan = async (params: {
  development: IDevelopment;
  actorId: Id;
  unitId: unknown;
  file: Buffer;
}): Promise<DashboardUnitJSON> => {
  const { development, actorId } = params;
  const developmentId = development._id as mongoose.Types.ObjectId;
  const unit = await requireRefInDevelopment(DevelopmentUnit, params.unitId, developmentId, 'unitId');
  if (!isMediaStorageConfigured()) throw new StorageNotConfiguredError();

  const result = await uploadImage(params.file, {
    userId: String(actorId),
    developmentId: String(developmentId),
    developmentName: development.name,
    type: 'development-scene',
    maxWidth: 2400,
    maxHeight: 2400,
    preserveQuality: true,
  });

  const oldPublicId = unit.floorplan?.publicId;
  const updated = await DevelopmentUnit.findOneAndUpdate(
    { _id: unit._id, developmentId, deletedAt: LIVE },
    {
      $set: {
        floorplan: {
          url: result.url,
          publicId: result.publicId,
          width: result.width || undefined,
          height: result.height || undefined,
        },
      },
    },
    { new: true, runValidators: true }
  );
  if (!updated) throw new NotFoundError('unitId not found in this development', { code: 'UNIT_NOT_FOUND' });

  // Remove the replaced image only after the new one is saved.
  if (oldPublicId && oldPublicId !== result.publicId) {
    try {
      await deleteImage(oldPublicId);
    } catch (err) {
      log.warn('Could not delete old unit floorplan:', err);
    }
  }

  await recordDevelopmentAudit({
    developmentId,
    action: 'unit.update',
    actorId,
    targetType: 'unit',
    targetId: updated._id as mongoose.Types.ObjectId,
    metadata: { floorplan: true, changes: { floorplan: { from: unit.floorplan?.url ?? null, to: result.url } } },
  });
  return toDashboardUnit(developmentId, updated);
};

export const MAX_UNIT_GALLERY = 30;

/**
 * Append uploaded images to a unit's gallery (max {@link MAX_UNIT_GALLERY}).
 * Uploads happen first; if saving fails the new images are removed again.
 */
export const addUnitGalleryImages = async (params: {
  development: IDevelopment;
  actorId: Id;
  unitId: unknown;
  files: Buffer[];
}): Promise<DashboardUnitJSON> => {
  const { development, actorId, files } = params;
  const developmentId = development._id as mongoose.Types.ObjectId;
  const unit = await requireRefInDevelopment(DevelopmentUnit, params.unitId, developmentId, 'unitId');
  if (files.length === 0) throw new ValidationError('No images uploaded', { code: 'NO_IMAGES' });
  if ((unit.gallery?.length ?? 0) + files.length > MAX_UNIT_GALLERY) {
    throw new ValidationError(`A unit gallery holds at most ${MAX_UNIT_GALLERY} images`, { code: 'GALLERY_FULL', params: { max: MAX_UNIT_GALLERY } });
  }
  if (!isMediaStorageConfigured()) throw new StorageNotConfiguredError();

  const uploaded: Array<{ url: string; publicId: string; width?: number; height?: number }> = [];
  try {
    for (const file of files) {
      // Sequential on purpose: keeps memory and storage-API concurrency bounded.
      // eslint-disable-next-line no-await-in-loop
      const r = await uploadImage(file, {
        userId: String(actorId),
        developmentId: String(developmentId),
        developmentName: development.name,
        type: 'development-scene',
        maxWidth: 2400,
        maxHeight: 2400,
      });
      uploaded.push({ url: r.url, publicId: r.publicId, width: r.width || undefined, height: r.height || undefined });
    }
    // Guarded on the current size so two concurrent uploads can't exceed the cap.
    const updated = await DevelopmentUnit.findOneAndUpdate(
      {
        _id: unit._id,
        developmentId,
        deletedAt: LIVE,
        [`gallery.${MAX_UNIT_GALLERY - uploaded.length}`]: { $exists: false },
      },
      { $push: { gallery: { $each: uploaded } } },
      { new: true, runValidators: true }
    );
    if (!updated) throw new ValidationError(`A unit gallery holds at most ${MAX_UNIT_GALLERY} images`, { code: 'GALLERY_FULL', params: { max: MAX_UNIT_GALLERY } });
    await recordDevelopmentAudit({
      developmentId,
      action: 'unit.update',
      actorId,
      targetType: 'unit',
      targetId: updated._id as mongoose.Types.ObjectId,
      metadata: { gallery: { added: uploaded.length } },
    });
    return toDashboardUnit(developmentId, updated);
  } catch (err) {
    await Promise.all(
      uploaded.map((u) => deleteImage(u.publicId).catch((e) => log.warn('Could not roll back gallery image:', e)))
    );
    throw err;
  }
};

/** Remove one gallery image by its position (as listed in the unit's gallery). */
export const removeUnitGalleryImage = async (params: {
  development: IDevelopment;
  actorId: Id;
  unitId: unknown;
  index: unknown;
}): Promise<DashboardUnitJSON> => {
  const { development, actorId } = params;
  const developmentId = development._id as mongoose.Types.ObjectId;
  const unit = await requireRefInDevelopment(DevelopmentUnit, params.unitId, developmentId, 'unitId');
  const index = Number(params.index);
  const gallery = unit.gallery ?? [];
  if (!Number.isInteger(index) || index < 0 || index >= gallery.length) {
    throw new NotFoundError('Gallery image not found', { code: 'IMAGE_NOT_FOUND' });
  }
  const target = gallery[index];
  // Pull by URL (gallery entries have no _id); URLs are unique per upload.
  const updated = await DevelopmentUnit.findOneAndUpdate(
    { _id: unit._id, developmentId, deletedAt: LIVE },
    { $pull: { gallery: { url: target.url } } },
    { new: true }
  );
  if (!updated) throw new NotFoundError('unitId not found in this development', { code: 'UNIT_NOT_FOUND' });
  if (target.publicId) {
    try {
      await deleteImage(target.publicId);
    } catch (err) {
      log.warn('Could not delete gallery image:', err);
    }
  }
  await recordDevelopmentAudit({
    developmentId,
    action: 'unit.update',
    actorId,
    targetType: 'unit',
    targetId: updated._id as mongoose.Types.ObjectId,
    metadata: { gallery: { removed: 1 } },
  });
  return toDashboardUnit(developmentId, updated);
};

/**
 * Put the unit's gallery in a new order: `urls` lists every photo once.
 * Each photo keeps everything it has (its place on the plan included). The
 * write is guarded on the gallery as it was read, so a photo added or removed
 * meanwhile turns it into a refusal to reload instead of a lost photo.
 */
export const reorderUnitGallery = async (params: {
  development: IDevelopment;
  actorId: Id;
  unitId: unknown;
  urls: unknown;
}): Promise<DashboardUnitJSON> => {
  const { development, actorId, urls } = params;
  const developmentId = development._id as mongoose.Types.ObjectId;
  const unit = await requireRefInDevelopment(DevelopmentUnit, params.unitId, developmentId, 'unitId');
  const gallery = unit.gallery ?? [];
  if (!isGalleryPermutation(urls, gallery)) {
    throw new ValidationError('The order must list every photo of the unit once', { code: 'GALLERY_ORDER_INVALID', field: 'urls' });
  }
  if (urls.every((u, i) => u === gallery[i].url)) return toDashboardUnit(developmentId, unit);
  const plain = (unit.toObject().gallery ?? []) as Array<{ url: string }>;
  const byUrl = new Map(plain.map((g) => [g.url, g]));
  const updated = await DevelopmentUnit.findOneAndUpdate(
    { _id: unit._id, developmentId, deletedAt: LIVE, 'gallery.url': { $all: urls }, gallery: { $size: gallery.length } },
    { $set: { gallery: urls.map((u) => byUrl.get(u)) } },
    { new: true, runValidators: true }
  );
  if (!updated) throw new ValidationError('The photos changed meanwhile; reload and try again', { code: 'GALLERY_ORDER_INVALID', field: 'urls' });
  await recordDevelopmentAudit({
    developmentId,
    action: 'unit.update',
    actorId,
    targetType: 'unit',
    targetId: updated._id as mongoose.Types.ObjectId,
    metadata: { gallery: { reordered: true } },
  });
  return toDashboardUnit(developmentId, updated);
};

/**
 * Place gallery photos on the unit's floor plan (or take them off). Each
 * change names its photo by URL, so a photo added or removed meanwhile
 * can't shift the spots onto the wrong picture.
 */
export const setUnitGallerySpots = async (params: {
  development: IDevelopment;
  actorId: Id;
  unitId: unknown;
  spots: unknown;
}): Promise<DashboardUnitJSON> => {
  const { development, actorId } = params;
  const developmentId = development._id as mongoose.Types.ObjectId;
  const unit = await requireRefInDevelopment(DevelopmentUnit, params.unitId, developmentId, 'unitId');
  if (!unit.floorplan?.url) {
    throw new ValidationError('Upload a floor plan before placing photos on it', { code: 'FLOORPLAN_REQUIRED', field: 'spots' });
  }
  const changes = assertUnitPhotoSpots(params.spots, (unit.gallery ?? []).map((g) => g.url));
  if (changes.length === 0) return toDashboardUnit(developmentId, unit);
  const $set: Record<string, unknown> = {};
  const $unset: Record<string, ''> = {};
  const arrayFilters: Record<string, string>[] = [];
  changes.forEach((c, i) => {
    arrayFilters.push({ [`p${i}.url`]: c.url });
    if (c.spot) $set[`gallery.$[p${i}].floorplanSpot`] = c.spot;
    else $unset[`gallery.$[p${i}].floorplanSpot`] = '';
  });
  const updated = await DevelopmentUnit.findOneAndUpdate(
    { _id: unit._id, developmentId, deletedAt: LIVE },
    { ...(Object.keys($set).length ? { $set } : {}), ...(Object.keys($unset).length ? { $unset } : {}) },
    { new: true, arrayFilters, runValidators: true }
  );
  if (!updated) throw new NotFoundError('unitId not found in this development', { code: 'UNIT_NOT_FOUND' });
  await recordDevelopmentAudit({
    developmentId,
    action: 'unit.update',
    actorId,
    targetType: 'unit',
    targetId: updated._id as mongoose.Types.ObjectId,
    metadata: { gallery: { spots: changes.filter((c) => c.spot).length } },
  });
  return toDashboardUnit(developmentId, updated);
};

/** Remove a unit's floor plan image. */
export const removeUnitFloorplan = async (params: {
  development: IDevelopment;
  actorId: Id;
  unitId: unknown;
}): Promise<DashboardUnitJSON> => {
  const { development, actorId } = params;
  const developmentId = development._id as mongoose.Types.ObjectId;
  const unit = await requireRefInDevelopment(DevelopmentUnit, params.unitId, developmentId, 'unitId');
  if (!unit.floorplan) return toDashboardUnit(developmentId, unit);
  const old = unit.floorplan;
  const updated = await DevelopmentUnit.findOneAndUpdate(
    { _id: unit._id, developmentId, deletedAt: LIVE },
    { $unset: { floorplan: 1 } },
    { new: true }
  );
  if (!updated) throw new NotFoundError('unitId not found in this development', { code: 'UNIT_NOT_FOUND' });
  if (old.publicId) {
    try {
      await deleteImage(old.publicId);
    } catch (err) {
      log.warn('Could not delete unit floorplan:', err);
    }
  }
  await recordDevelopmentAudit({
    developmentId,
    action: 'unit.update',
    actorId,
    targetType: 'unit',
    targetId: updated._id as mongoose.Types.ObjectId,
    metadata: { floorplan: true, changes: { floorplan: { from: old.url, to: null } } },
  });
  return toDashboardUnit(developmentId, updated);
};
