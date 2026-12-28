/**
 * Building an apartment's 360° tour: add a room, edit the rooms (order, names,
 * places on the plan), remove one. Every lookup is scoped to the development
 * in the route, so a unit of another one is a 404.
 */
import crypto from 'crypto';
import mongoose from 'mongoose';
import type { IDevelopment } from '../../../models/Development';
import DevelopmentUnit from '../../../models/DevelopmentUnit';
import { recordDevelopmentAudit } from '../../../services/developments/developmentAudit';
import { NotFoundError } from '../../../services/developments/developmentListingService';
import { requireRefInDevelopment } from '../../../services/developments/developmentRefs';
import { ValidationError } from '../../../services/developments/developmentService';
import { StorageNotConfiguredError, toDashboardUnit, type DashboardUnitJSON } from '../../../services/developments/unitAdminService';
import { deleteImage, isMediaStorageConfigured, uploadImage } from '../../../services/mediaService';
import { createLogger } from '../../../utils/logger';
import {
  MAX_PANORAMA_WIDTH,
  MAX_ROOM_NAME,
  MAX_TOUR_ROOMS,
  MIN_PANORAMA_WIDTH,
  panoramaProblem,
  parseRoomLabel,
  parseTourRooms,
  placesRooms,
  type TourRoom,
} from '../domain/tourRooms';

const log = createLogger('TourRoomService');

export interface TourActor {
  development: IDevelopment;
  actorId: mongoose.Types.ObjectId;
}

const devIdOf = (actor: TourActor) => actor.development._id as mongoose.Types.ObjectId;
const loadUnit = (actor: TourActor, unitId: unknown) => requireRefInDevelopment(DevelopmentUnit, unitId, devIdOf(actor), 'unitId');
type Unit = Awaited<ReturnType<typeof loadUnit>>;

const live = (actor: TourActor, unit: Unit) => ({ _id: unit._id, developmentId: devIdOf(actor), deletedAt: null });
const tourFull = () => new ValidationError(`A tour holds at most ${MAX_TOUR_ROOMS} rooms`, { code: 'TOUR_FULL', params: { max: MAX_TOUR_ROOMS } });
const roomsChanged = () => new ValidationError('The rooms changed meanwhile; reload and try again', { code: 'TOUR_ROOMS_CHANGED', field: 'rooms' });

const discard = async (publicId: string | undefined): Promise<void> => {
  if (!publicId) return;
  try {
    await deleteImage(publicId);
  } catch (err) {
    log.warn('Could not delete a 360° picture:', err);
  }
};

const labelRefusal = (field: 'kind' | 'name' | 'spot' | 'rooms'): ValidationError => {
  if (field === 'rooms') return roomsChanged();
  if (field === 'name') return new ValidationError(`A room name has at most ${MAX_ROOM_NAME} characters`, { code: 'FIELD_TOO_LONG', field, params: { max: MAX_ROOM_NAME } });
  return new ValidationError(`${field} is not valid`, { code: 'FIELD_INVALID', field });
};

const saved = async (actor: TourActor, unit: Unit | null, metadata: Record<string, unknown>): Promise<DashboardUnitJSON> => {
  if (!unit) throw new NotFoundError('unitId not found in this development', { code: 'UNIT_NOT_FOUND' });
  await recordDevelopmentAudit({
    developmentId: devIdOf(actor),
    action: 'unit.update',
    actorId: actor.actorId,
    targetType: 'unit',
    targetId: unit._id as mongoose.Types.ObjectId,
    metadata: { tourRooms: metadata },
  });
  return toDashboardUnit(devIdOf(actor), unit);
};

/** Add one room at the end of the tour. */
export const addTourRoom = async (
  actor: TourActor,
  unitId: unknown,
  input: { file?: Buffer; kind: unknown; name: unknown }
): Promise<DashboardUnitJSON> => {
  if (!input.file) throw new ValidationError('No file uploaded', { code: 'NO_IMAGES' });
  const label = parseRoomLabel(input.kind, input.name);
  if (label.ok === false) throw labelRefusal(label.field);
  const unit = await loadUnit(actor, unitId);
  if ((unit.tourRooms?.length ?? 0) >= MAX_TOUR_ROOMS) throw tourFull();
  if (!isMediaStorageConfigured()) throw new StorageNotConfiguredError();

  const uploaded = await uploadImage(input.file, {
    userId: String(actor.actorId),
    developmentId: String(devIdOf(actor)),
    developmentName: actor.development.name,
    type: 'development-tour',
    maxWidth: MAX_PANORAMA_WIDTH,
    maxHeight: MAX_PANORAMA_WIDTH / 2,
    preserveQuality: true,
  });
  let updated: Unit | null;
  try {
    const problem = panoramaProblem(uploaded.width, uploaded.height);
    if (problem === 'PANORAMA_SHAPE') throw new ValidationError('A 360° picture is twice as wide as it is high', { code: 'PANORAMA_SHAPE', field: 'panorama' });
    if (problem) throw new ValidationError('The 360° picture is too small', { code: 'PANORAMA_SMALL', field: 'panorama', params: { min: MIN_PANORAMA_WIDTH } });
    const room: TourRoom = { id: crypto.randomUUID(), ...label.value, url: uploaded.url, publicId: uploaded.publicId, width: uploaded.width, height: uploaded.height };
    // Guarded on the size as it is now, so two uploads at once can't exceed the cap.
    updated = await DevelopmentUnit.findOneAndUpdate(
      { ...live(actor, unit), [`tourRooms.${MAX_TOUR_ROOMS - 1}`]: { $exists: false } },
      { $push: { tourRooms: room } },
      { new: true, runValidators: true }
    );
    if (!updated) throw tourFull();
  } catch (error) {
    await discard(uploaded.publicId);
    throw error;
  }
  return saved(actor, updated, { added: 1 });
};

/** Save the rooms' order, names and places on the plan. */
export const editTourRooms = async (actor: TourActor, unitId: unknown, body: unknown): Promise<DashboardUnitJSON> => {
  const unit = await loadUnit(actor, unitId);
  const current = (unit.toObject().tourRooms ?? []) as TourRoom[];
  const parsed = parseTourRooms(body, current);
  if (parsed.ok === false) throw labelRefusal(parsed.field);
  if (!unit.floorplan?.url && placesRooms(current, parsed.value)) {
    throw new ValidationError('Upload a floor plan before placing rooms on it', { code: 'FLOORPLAN_REQUIRED', field: 'rooms' });
  }
  if (!parsed.value.length) return toDashboardUnit(devIdOf(actor), unit);
  const updated = await DevelopmentUnit.findOneAndUpdate(
    { ...live(actor, unit), $and: [{ tourRooms: { $size: current.length } }, { 'tourRooms.id': { $all: current.map((r) => r.id) } }] },
    { $set: { tourRooms: parsed.value } },
    { new: true, runValidators: true }
  );
  if (!updated) throw roomsChanged();
  return saved(actor, updated, { edited: true });
};

/** Take one room out of the tour. */
export const removeTourRoom = async (actor: TourActor, unitId: unknown, roomId: unknown): Promise<DashboardUnitJSON> => {
  const unit = await loadUnit(actor, unitId);
  const room = (unit.tourRooms ?? []).find((r) => r.id === roomId);
  if (!room) throw new NotFoundError('Room not found in this tour', { code: 'IMAGE_NOT_FOUND' });
  const updated = await DevelopmentUnit.findOneAndUpdate(live(actor, unit), { $pull: { tourRooms: { id: room.id } } }, { new: true });
  const result = await saved(actor, updated, { removed: 1 });
  await discard(room.publicId);
  return result;
};
