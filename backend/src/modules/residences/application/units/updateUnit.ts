import mongoose from 'mongoose';
import { Property } from '../../../properties/models';
import DevelopmentBuilding from '../../infrastructure/models/DevelopmentBuilding';
import DevelopmentFloor from '../../infrastructure/models/DevelopmentFloor';
import DevelopmentUnit, { IDevelopmentUnit } from '../../infrastructure/models/DevelopmentUnit';
import DevelopmentEntrance from '../../infrastructure/models/DevelopmentEntrance';
import { withOptionalTransaction } from '../../../../infrastructure/database/withOptionalTransaction';
import { PRICE_VISIBILITIES, UNIT_AVAILABILITY_STATES, UNIT_FEATURES, UNIT_VISIBILITIES, isPriceVisibility, isUnitAvailability, isUnitFeature, isUnitVisibility, roleHasPermission, type DevelopmentPermission, type DevelopmentRole, type UnitAvailability } from '../../domain/developments';
import { recomputeDevelopmentStats } from '../developmentService';
import { ValidationError } from '../../domain/errors';
import { checkUnitStoreys } from '../unitStoreys';
import { AuthorizationError, NotFoundError } from '../developmentListingService';
import { requireRefInDevelopment } from '../developmentRefs';
import { recordDevelopmentAudit, diffFields } from '../developmentAudit';
import { applyAvailabilityTransition, isDuplicateKeyError } from '../developmentInventoryService';
import { assertUnitValue } from '../unitRules';
import { applyErrorMeta, type ErrorDetails } from '../../domain/errorMeta';
import { assertTypeChangeKeepsLinks, resolveLinkedUnits, unlinkEverywhere, UnitLinkConflictError } from '../unitLinks';
import { applyToLinkedUnits, parseAlsoLinked } from '../linkedAvailability';
import { type Id, LIVE } from './unitAdminShared';
import { type DashboardUnitJSON, toDashboardUnit } from './unitList';
import { assertUnitNumber } from '../unitRules';

/** A 409 for a unit-number clash; the editor shows it next to the unit number. */
class UnitConflictError extends Error {
  readonly statusCode = 409;
  code?: string;
  details?: ErrorDetails;
  constructor(message: string, unitNumber: string) {
    super(message);
    this.name = 'UnitConflictError';
    applyErrorMeta(this, { code: 'UNIT_NUMBER_TAKEN', field: 'unitNumber', params: { number: unitNumber } });
  }
}

const PRICE_FIELDS = ['price', 'currency', 'pricePerSqm', 'priceVisibility'] as const;

const AVAILABILITY_FIELDS = ['availability'] as const;

const NUMBER_FIELDS = [
  'beds',
  'baths',
  'livingRooms',
  'totalArea',
  'netArea',
  'grossArea',
  'externalArea',
  'terraceArea',
  'balconies',
  'terraces',
  'price',
  'pricePerSqm',
] as const;

const STRING_FIELDS: Record<string, number> = {
  orientation: 60,
  viewType: 60,
  description: 4000,
  currency: 8,
  virtualTourUrl: 2000,
};

const REQUIRED_STRING_FIELDS: Record<string, number> = { unitNumber: 50, unitType: 60 };

const UPDATABLE_FIELDS = [
  'unitNumber',
  'unitType',
  'buildingId',
  'floorId',
  'entranceId',
  ...NUMBER_FIELDS,
  'storeys',
  'orientation',
  'viewType',
  'description',
  'virtualTourUrl',
  'currency',
  'features',
  'visibility',
  'priceVisibility',
  'availability',
  'linkedUnitIds',
] as const;

/** The permission a touched field requires. */
export const permissionForUnitField = (field: string): DevelopmentPermission => {
  if ((PRICE_FIELDS as readonly string[]).includes(field)) return 'price.change';
  if ((AVAILABILITY_FIELDS as readonly string[]).includes(field)) return 'availability.change';
  return 'unit.manage';
};

export const assertAllowed = (role: DevelopmentRole | undefined, fields: string[]): void => {
  const needed = new Set(fields.map(permissionForUnitField));
  const denied = [...needed].filter((p) => !role || !roleHasPermission(role, p));
  if (denied.length > 0) {
    throw new AuthorizationError(`You do not have permission to change these fields (requires ${denied.join(', ')})`, {
      code: 'FORBIDDEN_FIELDS',
      params: { permissions: denied.join(', ') },
    });
  }
};

export interface UpdateUnitParams {
  developmentId: mongoose.Types.ObjectId;
  role: DevelopmentRole | undefined;
  actorId: Id;
  unitId: unknown;
  payload: unknown;
}

export const updateUnit = async (params: UpdateUnitParams): Promise<DashboardUnitJSON> => {
  const { developmentId, role, actorId } = params;
  if (!params.payload || typeof params.payload !== 'object' || Array.isArray(params.payload)) {
    throw new ValidationError('Request body must be an object', { code: 'FIELD_INVALID' });
  }
  const body = params.payload as Record<string, unknown>;
  const touched = (UPDATABLE_FIELDS as readonly string[]).filter((f) => body[f] !== undefined);
  if (touched.length === 0) throw new ValidationError('No updatable fields supplied', { code: 'NO_CHANGES' });

  // Authorization first: a caller lacking a permission learns nothing more.
  assertAllowed(role, touched);

  const unit = await requireRefInDevelopment(DevelopmentUnit, params.unitId, developmentId, 'unitId');
  const before = unit.toObject() as unknown as Record<string, unknown>;

  const $set: Record<string, unknown> = {};
  const $unset: Record<string, ''> = {};

  for (const field of touched) {
    const value = body[field];
    if (field === 'storeys') {
      if (value === null) $unset.storeys = '';
      else $set.storeys = checkUnitStoreys(value);
    } else if ((NUMBER_FIELDS as readonly string[]).includes(field)) {
      if (value === null) $unset[field] = '';
      else if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
        throw new ValidationError(`${field} must be a non-negative number or null`, { code: 'FIELD_NOT_NUMBER', field });
      } else {
        assertUnitNumber(field, value);
        $set[field] = value;
      }
    } else if (field in STRING_FIELDS) {
      if (value === null) $unset[field] = '';
      else if (typeof value !== 'string') throw new ValidationError(`${field} must be a string or null`, { code: 'FIELD_INVALID', field });
      else {
        const v = value.trim();
        if (v.length > STRING_FIELDS[field]) {
          throw new ValidationError(`${field} must be at most ${STRING_FIELDS[field]} characters`, {
            code: 'FIELD_TOO_LONG',
            field,
            params: { max: STRING_FIELDS[field] },
          });
        }
        if (v) {
          assertUnitValue(field, v);
          $set[field] = field === 'currency' ? v.toUpperCase() : v;
        } else $unset[field] = '';
      }
    } else if (field in REQUIRED_STRING_FIELDS) {
      if (typeof value !== 'string' || !value.trim()) throw new ValidationError(`${field} is required`, { code: 'FIELD_REQUIRED', field });
      if (value.trim().length > REQUIRED_STRING_FIELDS[field]) {
        throw new ValidationError(`${field} must be at most ${REQUIRED_STRING_FIELDS[field]} characters`, {
          code: 'FIELD_TOO_LONG',
          field,
          params: { max: REQUIRED_STRING_FIELDS[field] },
        });
      }
      $set[field] = value.trim();
    } else if (field === 'features') {
      if (value === null) $set.features = [];
      else if (!Array.isArray(value) || !value.every(isUnitFeature)) {
        throw new ValidationError(`features must be a list of: ${UNIT_FEATURES.join(', ')}`, { code: 'FIELD_INVALID', field: 'features' });
      } else $set.features = Array.from(new Set(value));
    } else if (field === 'visibility') {
      if (!isUnitVisibility(value)) {
        throw new ValidationError(`visibility must be one of: ${UNIT_VISIBILITIES.join(', ')}`, { code: 'FIELD_INVALID', field: 'visibility' });
      }
      $set.visibility = value;
    } else if (field === 'priceVisibility') {
      if (!isPriceVisibility(value)) {
        throw new ValidationError(`priceVisibility must be one of: ${PRICE_VISIBILITIES.join(', ')}`, {
          code: 'FIELD_INVALID',
          field: 'priceVisibility',
        });
      }
      $set.priceVisibility = value;
    } else if (field === 'availability') {
      if (!isUnitAvailability(value)) {
        throw new ValidationError(`availability must be one of: ${UNIT_AVAILABILITY_STATES.join(', ')}`, {
          code: 'FIELD_INVALID',
          field: 'availability',
        });
      }
      $set.availability = value;
    }
  }

  // What it comes with (parking spots, storage rooms), and a type change that would break a link.
  const nextType = String($set.unitType ?? unit.unitType);
  if (touched.includes('linkedUnitIds')) {
    $set.linkedUnitIds = await resolveLinkedUnits(developmentId, unit, body.linkedUnitIds, nextType);
  }
  if (touched.includes('unitType') && nextType !== unit.unitType) {
    await assertTypeChangeKeepsLinks(developmentId, unit, nextType, $set.linkedUnitIds as unknown[] | undefined);
  }
  // The seller's choice: which of its parking spots / storage rooms take the new status too.
  const alsoLinked = parseAlsoLinked(
    body.alsoLinkedUnitIds,
    ($set.linkedUnitIds as unknown[] | undefined) ?? unit.linkedUnitIds ?? [],
    touched.includes('availability')
  );

  // Placement: building and floor are resolved inside this development, and the
  // resulting floor must belong to the resulting building.
  if (touched.includes('buildingId') || touched.includes('floorId')) {
    if (body.buildingId === null || body.floorId === null) {
      throw new ValidationError('buildingId and floorId cannot be cleared', {
        code: 'FIELD_REQUIRED',
        field: body.floorId === null ? 'floorId' : 'buildingId',
      });
    }
    const building = touched.includes('buildingId')
      ? await requireRefInDevelopment(DevelopmentBuilding, body.buildingId, developmentId, 'buildingId')
      : null;
    const floor = touched.includes('floorId')
      ? await requireRefInDevelopment(DevelopmentFloor, body.floorId, developmentId, 'floorId')
      : await DevelopmentFloor.findOne({ _id: unit.floorId, developmentId });
    const buildingId = building ? building._id : unit.buildingId;
    if (!floor || String(floor.buildingId) !== String(buildingId)) {
      throw new ValidationError('floorId must belong to the building', { code: 'FLOOR_NOT_IN_BUILDING', field: 'floorId' });
    }
    $set.buildingId = buildingId;
    $set.floorId = floor._id;
    // An entrance belongs to one building; moving building drops it.
    if (String(buildingId) !== String(unit.buildingId) && unit.entranceId) $unset.entranceId = '';
  }

  // Its entrance: one of its building's entrances, or none (null / '').
  if (touched.includes('entranceId')) {
    const buildingId = ($set.buildingId ?? unit.buildingId) as mongoose.Types.ObjectId;
    if (body.entranceId === null || body.entranceId === '') {
      if (unit.entranceId) $unset.entranceId = '';
    } else {
      const entrance = await requireRefInDevelopment(DevelopmentEntrance, body.entranceId, developmentId, 'entranceId');
      if (String(entrance.buildingId) !== String(buildingId)) {
        throw new ValidationError('entranceId must belong to the building', { code: 'ENTRANCE_NOT_IN_BUILDING', field: 'entranceId' });
      }
      $set.entranceId = entrance._id;
      delete $unset.entranceId;
    }
  }

  const update: mongoose.UpdateQuery<IDevelopmentUnit> = {};
  if (Object.keys($set).length) update.$set = $set;
  if (Object.keys($unset).length) update.$unset = $unset;

  let updated: IDevelopmentUnit | null;
  try {
    updated = await DevelopmentUnit.findOneAndUpdate(
      { _id: unit._id, developmentId, deletedAt: LIVE },
      update,
      { new: true, runValidators: true }
    );
  } catch (error) {
    if (isDuplicateKeyError(error) && String((error as Error).message).includes('linked_unit_once')) {
      throw new UnitLinkConflictError('One of these spots was just added to another unit. Reload and try again.', 'LINKS_TAKEN_RACE');
    }
    if (isDuplicateKeyError(error)) {
      const number = String($set.unitNumber ?? unit.unitNumber);
      throw new UnitConflictError(`A unit numbered "${number}" already exists here`, number);
    }
    throw error;
  }
  if (!updated) throw new NotFoundError('unitId not found in this development', { code: 'UNIT_NOT_FOUND' });

  const after = updated.toObject() as unknown as Record<string, unknown>;
  const changes = diffFields(before, after, touched.concat((touched.includes('buildingId') || touched.includes('floorId')) && !touched.includes('entranceId') ? ['entranceId'] : []));

  if (Object.keys(changes).length > 0) {
    await recordDevelopmentAudit({
      developmentId,
      action: 'unit.update',
      actorId,
      targetType: 'unit',
      targetId: updated._id as mongoose.Types.ObjectId,
      metadata: { changes: serializeChanges(changes) },
    });
  }
  if (changes.price) {
    await recordDevelopmentAudit({
      developmentId,
      action: 'price.change',
      actorId,
      targetType: 'unit',
      targetId: updated._id as mongoose.Types.ObjectId,
      metadata: { from: changes.price.from, to: changes.price.to, currency: updated.currency ?? null },
    });
  }
  if (changes.availability) {
    await recordDevelopmentAudit({
      developmentId,
      action: 'availability.change',
      actorId,
      targetType: 'unit',
      targetId: updated._id as mongoose.Types.ObjectId,
      metadata: { availability: updated.availability, from: changes.availability.from },
    });
    // Same side effects as PATCH .../availability: stats + follower alerts.
    await applyAvailabilityTransition(developmentId, [
      { prior: before.availability as UnitAvailability, unit: updated },
    ]);
  }
  if (alsoLinked.length && touched.includes('availability')) {
    await applyToLinkedUnits(developmentId, alsoLinked, updated.availability, actorId, updated.unitNumber);
  }

  return toDashboardUnit(developmentId, updated);
};

/** ObjectIds in an audit diff are stored as strings so the trail is readable. */
const serializeChanges = (
  changes: Record<string, { from: unknown; to: unknown }>
): Record<string, { from: unknown; to: unknown }> => {
  const s = (v: unknown) => (v instanceof mongoose.Types.ObjectId ? String(v) : v);
  return Object.fromEntries(
    Object.entries(changes).map(([k, c]) => [k, { from: s(c.from), to: s(c.to) }])
  );
};

/**
 * Soft-delete a unit. Listings attached to it keep their development-level
 * association but lose the unit/floor/building refs, so no listing points at a
 * unit that no longer exists. The listings themselves are never modified
 * otherwise.
 */
export const softDeleteUnit = async (params: {
  developmentId: mongoose.Types.ObjectId;
  actorId: Id;
  unitId: unknown;
}): Promise<void> => {
  const { developmentId, actorId } = params;
  const unit = await requireRefInDevelopment(DevelopmentUnit, params.unitId, developmentId, 'unitId');
  let detached = 0;
  await withOptionalTransaction(async (session) => {
    // A deleted unit keeps no links, so its spots can come with another unit.
    await DevelopmentUnit.updateOne(
      { _id: unit._id, developmentId },
      { $set: { deletedAt: new Date(), linkedUnitIds: [] } },
      { session }
    );
    const res = await Property.updateMany(
      { unitId: unit._id },
      { $unset: { unitId: '', floorId: '', buildingId: '', entranceId: '' } },
      { session }
    );
    detached = res.modifiedCount ?? 0;
    await recordDevelopmentAudit(
      {
        developmentId,
        action: 'unit.delete',
        actorId,
        targetType: 'unit',
        targetId: unit._id as mongoose.Types.ObjectId,
        metadata: { unitNumber: unit.unitNumber, detachedListings: detached },
      },
      session
    );
  });
  // No apartment keeps a deleted parking spot or storage room.
  await unlinkEverywhere(developmentId, unit._id);
  await recomputeDevelopmentStats(developmentId);
};
