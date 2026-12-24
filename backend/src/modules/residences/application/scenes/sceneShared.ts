import mongoose from 'mongoose';
import DevelopmentBuilding from '../../infrastructure/models/DevelopmentBuilding';
import DevelopmentFloor from '../../infrastructure/models/DevelopmentFloor';
import DevelopmentUnit from '../../infrastructure/models/DevelopmentUnit';
import DevelopmentEntrance from '../../infrastructure/models/DevelopmentEntrance';
import type { IUser } from '../../../users/models';
import { createLogger } from '../../../../infrastructure/logging/logger';
import { SCENE_TARGET_TYPES, HOTSPOT_LINK_TYPES, SCENE_VIEW_DIRECTIONS, isSceneViewDirection, type DevelopmentRole, type HotspotLinkType, type SceneTargetType, type SceneViewDirection } from '../../domain/developments';
import { ValidationError } from '../developmentService';

export const log = createLogger('DevelopmentSceneService');

export type Id = mongoose.Types.ObjectId;

export const MAX_VIEW_NAME_LENGTH = 80;

export const MAX_SORT_ORDER = 999;

export const isSceneTarget = (v: unknown): v is SceneTargetType =>
  typeof v === 'string' && (SCENE_TARGET_TYPES as readonly string[]).includes(v);

export const isLinkType = (v: unknown): v is HotspotLinkType =>
  typeof v === 'string' && (HOTSPOT_LINK_TYPES as readonly string[]).includes(v);

export const isBlank = (v: unknown): boolean => v === undefined || v === null || v === '';

/** undefined = not supplied; null = clear. */
export const parseViewName = (raw: unknown): string | null | undefined => {
  if (raw === undefined) return undefined;
  if (raw === null) return null;
  if (typeof raw !== 'string') throw new ValidationError('viewName must be a string', { code: 'FIELD_INVALID', field: 'viewName' });
  const name = raw.trim();
  if (name.length > MAX_VIEW_NAME_LENGTH) {
    throw new ValidationError(`viewName must be at most ${MAX_VIEW_NAME_LENGTH} characters`, { code: 'FIELD_TOO_LONG', field: 'viewName', params: { max: MAX_VIEW_NAME_LENGTH } });
  }
  return name || null;
};

export const parseViewDirection = (raw: unknown): SceneViewDirection | undefined => {
  if (isBlank(raw)) return undefined;
  if (!isSceneViewDirection(raw)) {
    throw new ValidationError(`viewDirection must be one of: ${SCENE_VIEW_DIRECTIONS.join(', ')}`, { code: 'FIELD_INVALID', field: 'viewDirection' });
  }
  return raw;
};

/** Accepts a number or a numeric string (multipart bodies are all strings). */
export const parseSortOrder = (raw: unknown): number | undefined => {
  if (isBlank(raw)) return undefined;
  const n = typeof raw === 'string' && /^\s*\d+\s*$/.test(raw) ? Number(raw) : raw;
  if (typeof n !== 'number' || !Number.isInteger(n) || n < 0 || n > MAX_SORT_ORDER) {
    throw new ValidationError(`sortOrder must be an integer between 0 and ${MAX_SORT_ORDER}`, { code: 'FIELD_RANGE', field: 'sortOrder', params: { min: 0, max: MAX_SORT_ORDER } });
  }
  return n;
};

/** Linkable entity models, by linkType (listing is handled separately). */
export const ENTITY_MODELS: Record<Exclude<HotspotLinkType, 'listing'>, mongoose.Model<any>> = {
  unit: DevelopmentUnit,
  building: DevelopmentBuilding,
  floor: DevelopmentFloor,
  entrance: DevelopmentEntrance,
};

export const groupHexIds = <T extends { linkType: HotspotLinkType; hex: string }>(items: T[]) => {
  const byType = new Map<HotspotLinkType, Set<string>>();
  for (const item of items) {
    if (!byType.has(item.linkType)) byType.set(item.linkType, new Set());
    byType.get(item.linkType)!.add(item.hex);
  }
  return byType;
};

export const toOids = (hexes: Iterable<string>): Id[] => [...hexes].map((h) => new mongoose.Types.ObjectId(h));

export interface SceneActor {
  developmentId: Id;
  developmentName?: string;
  user: IUser;
  role?: DevelopmentRole;
}
