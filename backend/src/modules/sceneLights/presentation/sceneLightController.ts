import type { Request, Response } from 'express';
import type mongoose from 'mongoose';
import { sendServiceError } from '../../../controllers/developmentController';
import type { IUser } from '../../../models/User';
import { putLightImage, removeLightImage, setMainLight, type SceneLightActor } from '../application/sceneLightService';

const actorOf = (req: Request): SceneLightActor => ({
  developmentId: req.development!._id as mongoose.Types.ObjectId,
  developmentName: req.development!.name,
  user: req.user as IUser,
});

/** PATCH /:developmentId/scenes/:sceneId/light — body `{ light }`: what the view's own picture shows. */
export const changeMainLight = async (req: Request, res: Response): Promise<void> => {
  try {
    res.json({ scene: await setMainLight(actorOf(req), req.params.sceneId, (req.body as { light?: unknown } | undefined)?.light) });
  } catch (error) {
    sendServiceError(res, error, 'set the time of day of a view');
  }
};

/** PUT /:developmentId/scenes/:sceneId/lights/:light (multipart `image`). */
export const uploadLightImage = async (req: Request, res: Response): Promise<void> => {
  try {
    res.json({ scene: await putLightImage(actorOf(req), req.params.sceneId, req.params.light, req.file?.buffer) });
  } catch (error) {
    sendServiceError(res, error, 'upload a time-of-day picture');
  }
};

/** DELETE /:developmentId/scenes/:sceneId/lights/:light */
export const deleteLightImage = async (req: Request, res: Response): Promise<void> => {
  try {
    res.json({ scene: await removeLightImage(actorOf(req), req.params.sceneId, req.params.light) });
  } catch (error) {
    sendServiceError(res, error, 'delete a time-of-day picture');
  }
};
