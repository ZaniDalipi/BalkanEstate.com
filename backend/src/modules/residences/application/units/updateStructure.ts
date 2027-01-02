import mongoose from 'mongoose';
import DevelopmentBuilding, { IDevelopmentBuilding } from '../../infrastructure/models/DevelopmentBuilding';
import DevelopmentFloor, { IDevelopmentFloor } from '../../infrastructure/models/DevelopmentFloor';
import { FLOOR_KINDS } from '../../domain/developments';
import { ValidationError } from '../../domain/errors';
import { NotFoundError } from '../developmentListingService';
import { requireRefInDevelopment } from '../developmentRefs';
import { recordDevelopmentAudit, diffFields } from '../developmentAudit';
import { checkKindChange } from '../buildingKind';
import { type Id, LIVE } from './unitAdminShared';

const optString = (
  value: unknown,
  field: string,
  max: number,
  $set: Record<string, unknown>,
  $unset: Record<string, ''>
): void => {
  if (value === null) $unset[field] = '';
  else if (typeof value !== 'string') throw new ValidationError(`${field} must be a string or null`, { code: 'FIELD_INVALID', field });
  else if (value.trim().length > max) {
    throw new ValidationError(`${field} must be at most ${max} characters`, { code: 'FIELD_TOO_LONG', field, params: { max } });
  }
  else if (value.trim()) $set[field] = value.trim();
  else $unset[field] = '';
};

const optCount = (
  value: unknown,
  field: string,
  $set: Record<string, unknown>,
  $unset: Record<string, ''>
): void => {
  if (value === null) $unset[field] = '';
  else if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) {
    throw new ValidationError(`${field} must be a non-negative integer or null`, { code: 'FIELD_NOT_NUMBER', field });
  } else if (value > 300) {
    throw new ValidationError(`${field} must be at most 300`, { code: 'FIELD_RANGE', field, params: { min: 0, max: 300 } });
  } else $set[field] = value;
};

const FLOOR_LEVELS = [-20, 300] as const;
const ORDERS = [-100_000, 100_000] as const;

const finiteNumber = (value: unknown, field: string): number => {
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new ValidationError(`${field} must be a number`, { code: 'FIELD_NOT_NUMBER', field });
  const [min, max] = field === 'level' ? FLOOR_LEVELS : ORDERS;
  if (value < min || value > max) throw new ValidationError(`${field} is out of range`, { code: 'FIELD_RANGE', field, params: { min, max } });
  return value;
};

const BUILDING_FIELDS = ['name', 'code', 'kind', 'description', 'totalFloors', 'basementLevels', 'order'] as const;

export const updateBuilding = async (params: {
  developmentId: mongoose.Types.ObjectId;
  actorId: Id;
  buildingId: unknown;
  payload: unknown;
}): Promise<IDevelopmentBuilding> => {
  const { developmentId, actorId } = params;
  const body = (params.payload ?? {}) as Record<string, unknown>;
  const touched = BUILDING_FIELDS.filter((f) => body[f] !== undefined);
  if (touched.length === 0) throw new ValidationError('No updatable fields supplied', { code: 'NO_CHANGES' });
  const building = await requireRefInDevelopment(DevelopmentBuilding, params.buildingId, developmentId, 'buildingId');
  const before = building.toObject() as unknown as Record<string, unknown>;

  const $set: Record<string, unknown> = {};
  const $unset: Record<string, ''> = {};
  for (const f of touched) {
    const v = body[f];
    if (f === 'name') {
      if (typeof v !== 'string' || !v.trim()) throw new ValidationError('building name is required', { code: 'FIELD_REQUIRED', field: 'name' });
      if (v.trim().length > 200) {
        throw new ValidationError('name must be at most 200 characters', { code: 'FIELD_TOO_LONG', field: 'name', params: { max: 200 } });
      }
      $set.name = v.trim();
    } else if (f === 'code') optString(v, f, 50, $set, $unset);
    else if (f === 'description') optString(v, f, 5000, $set, $unset);
    else if (f === 'totalFloors' || f === 'basementLevels') optCount(v, f, $set, $unset);
    else if (f === 'order') $set.order = finiteNumber(v, 'order');
    else if (f === 'kind') $set.kind = await checkKindChange(building, v);
  }
  const update: mongoose.UpdateQuery<IDevelopmentBuilding> = {};
  if (Object.keys($set).length) update.$set = $set;
  if (Object.keys($unset).length) update.$unset = $unset;
  const updated = await DevelopmentBuilding.findOneAndUpdate(
    { _id: building._id, developmentId, deletedAt: LIVE },
    update,
    { new: true, runValidators: true }
  );
  if (!updated) throw new NotFoundError('buildingId not found in this development', { code: 'BUILDING_NOT_FOUND' });

  const changes = diffFields(before, updated.toObject() as unknown as Record<string, unknown>, touched);
  if (Object.keys(changes).length > 0) {
    await recordDevelopmentAudit({
      developmentId,
      action: 'building.update',
      actorId,
      targetType: 'building',
      targetId: updated._id as mongoose.Types.ObjectId,
      metadata: { changes },
    });
  }
  return updated;
};

const FLOOR_FIELDS = ['label', 'level', 'kind', 'order'] as const;

export const updateFloor = async (params: {
  developmentId: mongoose.Types.ObjectId;
  actorId: Id;
  floorId: unknown;
  payload: unknown;
}): Promise<IDevelopmentFloor> => {
  const { developmentId, actorId } = params;
  const body = (params.payload ?? {}) as Record<string, unknown>;
  const touched = FLOOR_FIELDS.filter((f) => body[f] !== undefined);
  if (touched.length === 0) throw new ValidationError('No updatable fields supplied', { code: 'NO_CHANGES' });
  const floor = await requireRefInDevelopment(DevelopmentFloor, params.floorId, developmentId, 'floorId');
  const before = floor.toObject() as unknown as Record<string, unknown>;

  const $set: Record<string, unknown> = {};
  for (const f of touched) {
    const v = body[f];
    if (f === 'label') {
      if (typeof v !== 'string' || !v.trim()) throw new ValidationError('floor label is required', { code: 'FIELD_REQUIRED', field: 'label' });
      if (v.trim().length > 60) {
        throw new ValidationError('label must be at most 60 characters', { code: 'FIELD_TOO_LONG', field: 'label', params: { max: 60 } });
      }
      $set.label = v.trim();
    } else if (f === 'level') $set.level = finiteNumber(v, 'level');
    else if (f === 'order') $set.order = finiteNumber(v, 'order');
    else if (f === 'kind') {
      if (typeof v !== 'string' || !(FLOOR_KINDS as readonly string[]).includes(v)) {
        throw new ValidationError(`floor kind must be one of: ${FLOOR_KINDS.join(', ')}`, { code: 'FIELD_INVALID', field: 'kind' });
      }
      $set.kind = v;
    }
  }
  const updated = await DevelopmentFloor.findOneAndUpdate(
    { _id: floor._id, developmentId, deletedAt: LIVE },
    { $set },
    { new: true, runValidators: true }
  );
  if (!updated) throw new NotFoundError('floorId not found in this development', { code: 'FLOOR_NOT_FOUND' });

  const changes = diffFields(before, updated.toObject() as unknown as Record<string, unknown>, touched);
  if (Object.keys(changes).length > 0) {
    await recordDevelopmentAudit({
      developmentId,
      action: 'floor.update',
      actorId,
      targetType: 'floor',
      targetId: updated._id as mongoose.Types.ObjectId,
      metadata: { changes },
    });
  }
  return updated;
};
