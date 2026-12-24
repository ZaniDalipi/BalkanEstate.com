import mongoose from 'mongoose';
import { Property } from '../../../properties/models';
import DevelopmentBuilding from '../../infrastructure/models/DevelopmentBuilding';
import DevelopmentFloor from '../../infrastructure/models/DevelopmentFloor';
import DevelopmentUnit, { IDevelopmentUnit } from '../../infrastructure/models/DevelopmentUnit';
import { encodeId } from '../../../../shared/utils/idObfuscation';
import { escapeRegex } from '../../../../shared/utils/escapeRegex';
import { UNIT_AVAILABILITY_STATES, UNIT_VISIBILITIES, isUnitAvailability, isUnitVisibility, type UnitAvailability } from '../../domain/developments';
import { ValidationError } from '../../domain/errors';
import { toObjectId } from '../developmentRefs';
import { resolveEffectiveAvailability, type AvailabilitySource } from '../../domain/unitAvailability';
import { tourUrlProblem } from '../../domain/unitTour';
import { type Id, LIVE, NUMERIC_COLLATION } from './unitAdminShared';

export interface DashboardUnitJSON extends Record<string, unknown> {
  effectiveAvailability: UnitAvailability;
  availabilitySource: AvailabilitySource;
  buildingName: string | null;
  floorLabel: string | null;
  floorLevel: number | null;
  linkedListings: Array<{ id: string; title: string; status: string; hasTour: boolean }>;
  /** For a parking spot / storage room: the units it comes with (so the editor can show it is taken). */
  soldWith: Array<{ id: string; unitNumber: string }>;
}

/**
 * Enrich units for the dashboard with ONE batched Property query (statuses and
 * titles of every linked listing) and one query each for buildings/floors.
 */
const withoutPublicId = (img: unknown): unknown => {
  if (!img || typeof img !== 'object') return img;
  const { publicId: _omit, ...rest } = img as Record<string, unknown>;
  return rest;
};

export const toDashboardUnits = async (
  developmentId: Id,
  units: IDevelopmentUnit[]
): Promise<DashboardUnitJSON[]> => {
  if (units.length === 0) return [];
  const listingIds = Array.from(
    new Set(units.flatMap((u) => (u.listingIds ?? []).map(String)))
  ).map((id) => new mongoose.Types.ObjectId(id));
  const buildingIds = Array.from(new Set(units.map((u) => String(u.buildingId))));
  const floorIds = Array.from(new Set(units.map((u) => String(u.floorId))));

  const [listings, buildings, floors, owners] = await Promise.all([
    listingIds.length
      ? Property.find({ _id: { $in: listingIds } }).select('title status virtualTour360Url').lean()
      : Promise.resolve([]),
    DevelopmentBuilding.find({ _id: { $in: buildingIds }, developmentId }).select('name').lean(),
    DevelopmentFloor.find({ _id: { $in: floorIds }, developmentId }).select('label level').lean(),
    DevelopmentUnit.find({ developmentId, deletedAt: LIVE, linkedUnitIds: { $in: units.map((u) => u._id) } })
      .select('unitNumber linkedUnitIds')
      .lean(),
  ]);
  const listingById = new Map(listings.map((l) => [String(l._id), l]));
  const buildingName = new Map(buildings.map((b) => [String(b._id), b.name]));
  const floorById = new Map(floors.map((f) => [String(f._id), f]));

  return units.map((u) => {
    const linked = (u.listingIds ?? [])
      .map((id) => listingById.get(String(id)))
      .filter((l): l is NonNullable<typeof l> => !!l);
    const effective = resolveEffectiveAvailability(
      u.availability,
      linked.map((l) => l.status)
    );
    const floor = floorById.get(String(u.floorId));
    const json = u.toJSON() as Record<string, unknown>;
    // Storage keys stay server-side; the dashboard only needs URLs.
    if (json.floorplan) json.floorplan = withoutPublicId(json.floorplan);
    if (Array.isArray(json.gallery)) json.gallery = json.gallery.map(withoutPublicId);
    return {
      ...json,
      effectiveAvailability: effective.availability,
      availabilitySource: effective.source,
      buildingName: buildingName.get(String(u.buildingId)) ?? null,
      floorLabel: floor?.label ?? null,
      floorLevel: floor?.level ?? null,
      linkedListings: linked.map((l) => ({
        id: encodeId(String(l._id)),
        title: l.title ?? '',
        status: String(l.status ?? ''),
        // The editor says when the unit shows its listing's tour instead of its own.
        hasTour: typeof l.virtualTour360Url === 'string' && !!l.virtualTour360Url && !tourUrlProblem(l.virtualTour360Url),
      })),
      soldWith: owners
        .filter((o) => (o.linkedUnitIds ?? []).some((id) => String(id) === String(u._id)))
        .map((o) => ({ id: encodeId(String(o._id)), unitNumber: o.unitNumber })),
    };
  });
};

export const toDashboardUnit = async (developmentId: Id, unit: IDevelopmentUnit): Promise<DashboardUnitJSON> =>
  (await toDashboardUnits(developmentId, [unit]))[0];

export const UNIT_SORTS = [
  'unitNumber',
  '-unitNumber',
  'price',
  '-price',
  'floor',
  '-floor',
  'updatedAt',
  '-updatedAt',
] as const;

export type UnitSort = (typeof UNIT_SORTS)[number];

export interface UnitListQuery {
  search?: unknown;
  buildingId?: unknown;
  floorId?: unknown;
  availability?: unknown;
  visibility?: unknown;
  /** Comma-separated unit types (e.g. "parking,storage"). */
  unitType?: unknown;
  /** 'true' → only units with at least one linked listing; 'false' → only units without. */
  hasListing?: unknown;
  /** Comma-separated unit ids (encoded or raw, ≤200): fetch exactly these units. */
  ids?: unknown;
  sort?: unknown;
  limit?: unknown;
  skip?: unknown;
}

const present = (v: unknown): boolean => v !== undefined && v !== null && v !== '';

export const listDashboardUnits = async (
  developmentId: mongoose.Types.ObjectId,
  q: UnitListQuery
): Promise<{ units: DashboardUnitJSON[]; total: number }> => {
  const match: Record<string, unknown> = { developmentId, deletedAt: LIVE };

  if (present(q.buildingId)) {
    const id = toObjectId(q.buildingId);
    if (!id) throw new ValidationError('Invalid buildingId', { code: 'FIELD_INVALID', field: 'buildingId' });
    match.buildingId = id;
  }
  if (present(q.floorId)) {
    const id = toObjectId(q.floorId);
    if (!id) throw new ValidationError('Invalid floorId', { code: 'FIELD_INVALID', field: 'floorId' });
    match.floorId = id;
  }
  if (present(q.availability)) {
    if (!isUnitAvailability(q.availability)) {
      throw new ValidationError(`availability must be one of: ${UNIT_AVAILABILITY_STATES.join(', ')}`, { code: 'FIELD_INVALID', field: 'availability' });
    }
    match.availability = q.availability;
  }
  if (present(q.visibility)) {
    if (!isUnitVisibility(q.visibility)) {
      throw new ValidationError(`visibility must be one of: ${UNIT_VISIBILITIES.join(', ')}`, { code: 'FIELD_INVALID', field: 'visibility' });
    }
    // Legacy units predate the field; treat missing as public.
    match.visibility = q.visibility === 'public' ? { $ne: 'hidden' } : 'hidden';
  }
  if (present(q.ids)) {
    if (typeof q.ids !== 'string') throw new ValidationError('ids must be a comma-separated string', { code: 'FIELD_INVALID', field: 'ids' });
    const parts = q.ids.split(',').map((x) => x.trim()).filter(Boolean);
    if (parts.length > 200) throw new ValidationError('ids accepts at most 200 ids', { code: 'BULK_TOO_MANY', field: 'ids', params: { max: 200 } });
    const ids = parts.map((x) => toObjectId(x));
    if (ids.some((id) => !id)) throw new ValidationError('Invalid id in ids', { code: 'FIELD_INVALID', field: 'ids' });
    match._id = { $in: ids };
  }
  if (present(q.unitType)) {
    if (typeof q.unitType !== 'string') throw new ValidationError('unitType must be a comma-separated string', { code: 'FIELD_INVALID', field: 'unitType' });
    const types = q.unitType.split(',').map((x) => x.trim()).filter(Boolean).slice(0, 20);
    if (types.length) match.unitType = { $in: types };
  }
  if (present(q.hasListing)) {
    if (q.hasListing !== 'true' && q.hasListing !== 'false') {
      throw new ValidationError('hasListing must be true or false', { code: 'FIELD_INVALID', field: 'hasListing' });
    }
    match['listingIds.0'] = { $exists: q.hasListing === 'true' };
  }
  if (present(q.search)) {
    if (typeof q.search !== 'string') throw new ValidationError('search must be a string', { code: 'FIELD_INVALID', field: 'search' });
    const term = q.search.trim().slice(0, 100);
    if (term) match.unitNumber = { $regex: escapeRegex(term), $options: 'i' };
  }

  const sort: UnitSort = present(q.sort) ? (q.sort as UnitSort) : 'unitNumber';
  if (!(UNIT_SORTS as readonly string[]).includes(String(sort))) {
    throw new ValidationError(`sort must be one of: ${UNIT_SORTS.join(', ')}`, { code: 'FIELD_INVALID', field: 'sort' });
  }
  const rawLimit = Number(q.limit);
  const limit = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(Math.floor(rawLimit), 200) : 50;
  const rawSkip = Number(q.skip);
  const skip = Number.isFinite(rawSkip) && rawSkip > 0 ? Math.floor(rawSkip) : 0;

  const dir: 1 | -1 = sort.startsWith('-') ? -1 : 1;
  const key = sort.replace(/^-/, '');

  let units: IDevelopmentUnit[];
  if (key === 'floor') {
    // Floor order is the floor's numeric level, which lives on the floor.
    const rows = await DevelopmentUnit.aggregate([
      { $match: match },
      {
        $lookup: {
          from: DevelopmentFloor.collection.name,
          localField: 'floorId',
          foreignField: '_id',
          as: '__floor',
          pipeline: [{ $project: { level: 1 } }],
        },
      },
      { $addFields: { __floorLevel: { $ifNull: [{ $first: '$__floor.level' }, null] } } },
      { $sort: { __floorLevel: dir, unitNumber: dir, _id: 1 } },
      { $skip: skip },
      { $limit: limit },
      { $project: { __floor: 0, __floorLevel: 0 } },
    ]).collation(NUMERIC_COLLATION);
    units = rows.map((r) => DevelopmentUnit.hydrate(r) as IDevelopmentUnit);
  } else {
    const sortSpec: Record<string, 1 | -1> =
      key === 'unitNumber' ? { unitNumber: dir, _id: 1 } : { [key]: dir, unitNumber: 1, _id: 1 };
    units = await DevelopmentUnit.find(match)
      .collation(NUMERIC_COLLATION)
      .sort(sortSpec)
      .skip(skip)
      .limit(limit);
  }

  const [enriched, total] = await Promise.all([
    toDashboardUnits(developmentId, units),
    DevelopmentUnit.countDocuments(match),
  ]);
  return { units: enriched, total };
};
