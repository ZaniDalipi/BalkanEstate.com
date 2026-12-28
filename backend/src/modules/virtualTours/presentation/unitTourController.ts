import type { Request, Response } from 'express';
import type mongoose from 'mongoose';
import { sendServiceError } from '../../../controllers/developmentController';
import type { IUser } from '../../../models/User';
import { addTourRoom, editTourRooms, removeTourRoom, type TourActor } from '../application/unitTourService';

const actorOf = (req: Request): TourActor => ({
  development: req.development!,
  actorId: (req.user as IUser)._id as mongoose.Types.ObjectId,
});

const bodyOf = (req: Request): Record<string, unknown> => (req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {});

/** POST /:developmentId/units/:unitId/tour-rooms (multipart `panorama`, `kind`, `name`). */
export const uploadTourRoom = async (req: Request, res: Response): Promise<void> => {
  try {
    const { kind, name } = bodyOf(req);
    res.status(201).json({ unit: await addTourRoom(actorOf(req), req.params.unitId, { file: req.file?.buffer, kind, name }) });
  } catch (error) {
    sendServiceError(res, error, 'upload a 360° room');
  }
};

/** PATCH /:developmentId/units/:unitId/tour-rooms — body `{ rooms: [{ id, kind, name, spot }] }`: every room once, in order. */
export const updateTourRooms = async (req: Request, res: Response): Promise<void> => {
  try {
    res.json({ unit: await editTourRooms(actorOf(req), req.params.unitId, bodyOf(req).rooms) });
  } catch (error) {
    sendServiceError(res, error, 'edit the 360° rooms');
  }
};

/** DELETE /:developmentId/units/:unitId/tour-rooms/:roomId */
export const deleteTourRoom = async (req: Request, res: Response): Promise<void> => {
  try {
    res.json({ unit: await removeTourRoom(actorOf(req), req.params.unitId, req.params.roomId) });
  } catch (error) {
    sendServiceError(res, error, 'delete a 360° room');
  }
};
