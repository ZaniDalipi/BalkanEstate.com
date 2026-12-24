/**
 * Switching a building between an apartment block ('building', with floors) and a zone
 * ('zone', villas on one level). A block becomes a zone only while it has at most one
 * floor — that floor becomes the zone's level; a zone can always become a block.
 */
import mongoose from 'mongoose';
import DevelopmentFloor from '../infrastructure/models/DevelopmentFloor';
import { BUILDING_KINDS, isBuildingKind, type BuildingKind } from '../domain/developments';
import { ValidationError } from './developmentService';

/** Pure rule: the kind to store, or a ValidationError explaining why not. */
export const decideKindChange = (current: BuildingKind | undefined, next: unknown, floorCount: number): BuildingKind => {
  if (!isBuildingKind(next)) {
    throw new ValidationError(`kind must be one of: ${BUILDING_KINDS.join(', ')}`, { code: 'FIELD_INVALID', field: 'kind' });
  }
  if (next === 'zone' && (current ?? 'building') !== 'zone' && floorCount > 1) {
    throw new ValidationError('a zone keeps its homes on one level; this building has more floors', {
      code: 'ZONE_NEEDS_ONE_LEVEL',
      field: 'kind',
      params: { floors: floorCount },
    });
  }
  return next;
};

/** The checked kind for a building of this development, counting its live floors. */
export const checkKindChange = async (
  building: { _id: unknown; developmentId: mongoose.Types.ObjectId; kind?: BuildingKind },
  next: unknown
): Promise<BuildingKind> => {
  const floorCount = next === 'zone'
    ? await DevelopmentFloor.countDocuments({ developmentId: building.developmentId, buildingId: building._id, deletedAt: null })
    : 0;
  return decideKindChange(building.kind, next, floorCount);
};
