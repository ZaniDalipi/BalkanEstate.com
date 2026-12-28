/**
 * Adding, replacing and removing the times of day of a building view. Like
 * replacing the view's own picture, a change is live at once; the regions are
 * untouched. Every lookup is scoped to the development in the route.
 */
import mongoose from 'mongoose';
import DevelopmentScene, { type IDevelopmentScene } from '../../../models/DevelopmentScene';
import type { IUser } from '../../../models/User';
import { recordDevelopmentAudit } from '../../../services/developments/developmentAudit';
import { NotFoundError } from '../../../services/developments/developmentListingService';
import { requireObjectId } from '../../../services/developments/developmentRefs';
import { ValidationError } from '../../../services/developments/developmentService';
import { StorageNotConfiguredError } from '../../../services/developments/unitAdminService';
import { deleteImage, isMediaStorageConfigured, uploadImage } from '../../../services/mediaService';
import { createLogger } from '../../../utils/logger';
import { DEFAULT_SCENE_LIGHT, SCENE_LIGHTS, aspectChangedBetween, isSceneLight, type SceneLight } from '../domain/sceneLights';

const log = createLogger('SceneLightService');

export interface SceneLightActor {
  developmentId: mongoose.Types.ObjectId;
  developmentName?: string;
  user: IUser;
}

const liveScene = (actor: SceneLightActor, sceneId: unknown) => ({
  _id: requireObjectId(sceneId, 'sceneId'),
  developmentId: actor.developmentId,
  deletedAt: null,
});

const viewNotFound = () => new NotFoundError('Scene not found', { code: 'VIEW_NOT_FOUND' });
const lightTaken = () => new ValidationError('Another picture of this view already shows that time of day', { code: 'LIGHT_TAKEN', field: 'light' });

const requireLight = (raw: unknown): SceneLight => {
  if (!isSceneLight(raw)) throw new ValidationError(`light must be one of: ${SCENE_LIGHTS.join(', ')}`, { code: 'FIELD_INVALID', field: 'light' });
  return raw;
};

const discard = async (publicId: string | undefined): Promise<void> => {
  if (!publicId) return;
  try {
    await deleteImage(publicId);
  } catch (err) {
    log.warn('Could not delete a time-of-day picture:', err);
  }
};

const audit = (actor: SceneLightActor, scene: IDevelopmentScene, metadata: Record<string, unknown>) =>
  recordDevelopmentAudit({
    developmentId: actor.developmentId,
    action: 'scene.update',
    actorId: actor.user._id as mongoose.Types.ObjectId,
    targetType: 'scene',
    targetId: scene._id as mongoose.Types.ObjectId,
    metadata: { viewKey: scene.viewKey, ...metadata },
  });

/** Say which time of day the view's own picture shows. */
export const setMainLight = async (actor: SceneLightActor, sceneId: unknown, rawLight: unknown): Promise<IDevelopmentScene> => {
  const light = requireLight(rawLight);
  const filter = liveScene(actor, sceneId);
  const before = await DevelopmentScene.findOne(filter);
  if (!before) throw viewNotFound();
  if (before.light === light) return before;
  const scene = await DevelopmentScene.findOneAndUpdate({ ...filter, 'lightImages.light': { $ne: light } }, { $set: { light } }, { new: true });
  if (!scene) throw lightTaken();
  await audit(actor, scene, { changes: { light: { from: before.light, to: light } } });
  return scene;
};

/** Add the view's picture for a time of day, or replace the one it has. */
export const putLightImage = async (
  actor: SceneLightActor,
  sceneId: unknown,
  rawLight: unknown,
  file: Buffer | undefined
): Promise<IDevelopmentScene> => {
  const light = requireLight(rawLight);
  if (!file) throw new ValidationError('No file uploaded', { code: 'NO_IMAGES' });
  const filter = liveScene(actor, sceneId);
  const before = await DevelopmentScene.findOne(filter);
  if (!before) throw viewNotFound();
  if ((before.light ?? DEFAULT_SCENE_LIGHT) === light) throw lightTaken();
  if (!isMediaStorageConfigured()) throw new StorageNotConfiguredError();

  const uploaded = await uploadImage(file, {
    userId: String(actor.user._id),
    developmentId: String(actor.developmentId),
    developmentName: actor.developmentName,
    type: 'development-scene',
    maxWidth: 2560,
    maxHeight: 2560,
    preserveQuality: true,
  });
  let previous: IDevelopmentScene | null;
  try {
    // Another shape would slide the building under its regions.
    if (aspectChangedBetween(before.imageWidth, before.imageHeight, uploaded.width, uploaded.height)) {
      throw new ValidationError('The picture must have the same shape as the view’s main picture', {
        code: 'LIGHT_SHAPE',
        field: 'image',
        params: { width: before.imageWidth, height: before.imageHeight },
      });
    }
    const image = { light, url: uploaded.url, publicId: uploaded.publicId, width: uploaded.width, height: uploaded.height };
    // One step, so two uploads of the same light can't both stay.
    previous = await DevelopmentScene.findOneAndUpdate(
      { ...filter, light: { $ne: light } },
      [{ $set: { lightImages: { $concatArrays: [{ $filter: { input: { $ifNull: ['$lightImages', []] }, cond: { $ne: ['$$this.light', light] } } }, [image]] } } }],
      { new: false }
    );
    if (!previous) throw lightTaken();
  } catch (error) {
    await discard(uploaded.publicId);
    throw error;
  }
  const replaced = (previous.lightImages ?? []).find((l) => l.light === light);
  await discard(replaced?.publicId);
  await audit(actor, previous, { light: { [replaced ? 'replaced' : 'added']: light } });
  const scene = await DevelopmentScene.findOne(filter);
  if (!scene) throw viewNotFound();
  return scene;
};

/** Take a time of day away again. The view's own picture is replaced or deleted with the view. */
export const removeLightImage = async (actor: SceneLightActor, sceneId: unknown, rawLight: unknown): Promise<IDevelopmentScene> => {
  const light = requireLight(rawLight);
  const filter = liveScene(actor, sceneId);
  const before = await DevelopmentScene.findOne(filter);
  if (!before) throw viewNotFound();
  const target = (before.lightImages ?? []).find((l) => l.light === light);
  if (!target) throw new NotFoundError('This view has no picture for that time of day', { code: 'IMAGE_NOT_FOUND' });
  const scene = await DevelopmentScene.findOneAndUpdate(filter, { $pull: { lightImages: { light, url: target.url } } }, { new: true });
  if (!scene) throw viewNotFound();
  await discard(target.publicId);
  await audit(actor, scene, { light: { removed: light } });
  return scene;
};
