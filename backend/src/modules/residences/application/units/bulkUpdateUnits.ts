import mongoose from 'mongoose';
import DevelopmentUnit from '../../infrastructure/models/DevelopmentUnit';
import { UNIT_AVAILABILITY_STATES, UNIT_VISIBILITIES, isUnitAvailability, isUnitVisibility, type DevelopmentRole } from '../../domain/developments';
import { recomputeDevelopmentStats } from '../developmentService';
import { ValidationError } from '../../domain/errors';
import { toObjectId } from '../developmentRefs';
import { recordDevelopmentAudit } from '../developmentAudit';
import { applyAvailabilityTransition } from '../developmentInventoryService';
import { linkedIdsOf } from '../linkedAvailability';
import { type Id, LIVE } from './unitAdminShared';
import { assertAllowed } from './updateUnit';

export const MAX_BULK_UNITS = 500;

export const bulkUpdateUnits = async (params: {
  developmentId: mongoose.Types.ObjectId;
  role: DevelopmentRole | undefined;
  actorId: Id;
  payload: unknown;
}): Promise<{ updated: number }> => {
  const { developmentId, role, actorId } = params;
  const body = (params.payload ?? {}) as Record<string, unknown>;
  const { unitIds, availability, visibility, includeLinked } = body;
  if (includeLinked !== undefined && typeof includeLinked !== 'boolean') {
    throw new ValidationError('includeLinked must be true or false', { code: 'FIELD_INVALID', field: 'includeLinked' });
  }

  const touched: string[] = [];
  if (availability !== undefined) touched.push('availability');
  if (visibility !== undefined) touched.push('visibility');
  if (touched.length === 0) throw new ValidationError('Supply availability and/or visibility', { code: 'NO_CHANGES' });
  assertAllowed(role, touched);

  if (!Array.isArray(unitIds) || unitIds.length === 0) {
    throw new ValidationError('unitIds must be a non-empty array', { code: 'BULK_EMPTY' });
  }
  if (unitIds.length > MAX_BULK_UNITS) {
    throw new ValidationError(`A bulk update is limited to ${MAX_BULK_UNITS} units`, { code: 'BULK_TOO_MANY', params: { max: MAX_BULK_UNITS } });
  }
  const ids = unitIds.map((raw) => {
    const id = toObjectId(raw);
    if (!id) throw new ValidationError('Every unitId must be a valid id', { code: 'FIELD_INVALID', field: 'unitIds' });
    return id;
  });
  if (availability !== undefined && !isUnitAvailability(availability)) {
    throw new ValidationError(`availability must be one of: ${UNIT_AVAILABILITY_STATES.join(', ')}`, { code: 'FIELD_INVALID', field: 'availability' });
  }
  if (visibility !== undefined && !isUnitVisibility(visibility)) {
    throw new ValidationError(`visibility must be one of: ${UNIT_VISIBILITIES.join(', ')}`, { code: 'FIELD_INVALID', field: 'visibility' });
  }

  // The seller asked for the parking spots / storage rooms of the selected units to follow.
  if (includeLinked === true && availability !== undefined) {
    const known = new Set(ids.map(String));
    for (const id of await linkedIdsOf(developmentId, ids)) {
      if (!known.has(String(id))) {
        known.add(String(id));
        ids.push(id as mongoose.Types.ObjectId);
      }
    }
  }
  const scope = { _id: { $in: ids }, developmentId, deletedAt: LIVE };
  // Remember which units were not yet available, to alert only on a real
  // transition (same semantics as the single-unit path).
  const becomingAvailable =
    availability === 'available'
      ? await DevelopmentUnit.find({ ...scope, availability: { $ne: 'available' } }).select('_id availability')
      : [];

  const $set: Record<string, unknown> = {};
  if (availability !== undefined) $set.availability = availability;
  if (visibility !== undefined) $set.visibility = visibility;
  const result = await DevelopmentUnit.updateMany(scope, { $set });

  await recordDevelopmentAudit({
    developmentId,
    action: 'unit.bulk_update',
    actorId,
    targetType: 'unit',
    metadata: {
      unitIds: ids.map(String),
      matched: result.matchedCount,
      modified: result.modifiedCount,
      ...$set,
    },
  });

  if (availability !== undefined) {
    const fresh = becomingAvailable.length
      ? await DevelopmentUnit.find({ _id: { $in: becomingAvailable.map((u) => u._id) } })
      : [];
    const prior = new Map(becomingAvailable.map((u) => [String(u._id), u.availability]));
    await applyAvailabilityTransition(
      developmentId,
      fresh.map((unit) => ({ prior: prior.get(String(unit._id)), unit }))
    );
  } else {
    await recomputeDevelopmentStats(developmentId);
  }
  return { updated: result.matchedCount };
};
