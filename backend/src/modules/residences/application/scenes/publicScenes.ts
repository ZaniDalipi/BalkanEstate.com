import mongoose from 'mongoose';
import Development from '../../infrastructure/models/Development';
import DevelopmentScene, { type IHotspot } from '../../infrastructure/models/DevelopmentScene';
import DevelopmentBuilding from '../../infrastructure/models/DevelopmentBuilding';
import DevelopmentFloor from '../../infrastructure/models/DevelopmentFloor';
import { Property } from '../../../properties/models';
import { encodeId } from '../../../../shared/utils/idObfuscation';
import { DEFAULT_SCENE_VIEW_KEY, type HotspotLinkType, type HotspotShape, type SceneTargetType, type SceneViewDirection } from '../../domain/developments';
import { toObjectId, requireObjectId } from '../developmentRefs';
import { ValidationError } from '../developmentService';
import { NotFoundError } from '../developmentListingService';
import { publicResidenceFilter } from '../../domain/billing/publicResidenceFilter';
import { effectiveTour } from '../../domain/unitTour';
import { ENTITY_MODELS, type Id, groupHexIds, isBlank, isLinkType, isSceneTarget, toOids } from './sceneShared';

/** Public facts about a listing a region links to (for the explorer's hover card). */
export interface PublicListingSummary {
  title?: string;
  price?: number;
  listingType?: 'sale' | 'rent';
  rentPeriod?: string;
  /** m² (net area when given, else the listing's main area). */
  area?: number;
  beds?: number;
  baths?: number;
  floorNumber?: number;
  totalFloors?: number;
  propertyType?: string;
  status?: string;
  imageUrl?: string;
  /** The listing has a 360° virtual tour. */
  hasTour?: boolean;
}

export interface PublicHotspot {
  id: string;
  shape: HotspotShape;
  points: number[][];
  label?: string;
  linkType: HotspotLinkType;
  linkId: string;
  z: number;
  listing?: PublicListingSummary;
}

type ListingLean = {
  _id: unknown;
  title?: string;
  price?: number;
  listingType?: 'sale' | 'rent';
  rentPeriod?: string;
  netArea?: number;
  sqft?: number;
  beds?: number;
  baths?: number;
  floorNumber?: number;
  totalFloors?: number;
  propertyType?: string;
  status?: string;
  imageUrl?: string;
  images?: Array<{ url?: string }>;
  virtualTour360Url?: string;
};

const LISTING_SUMMARY_FIELDS =
  '_id title price listingType rentPeriod netArea sqft beds baths floorNumber totalFloors propertyType status imageUrl images virtualTour360Url';

const positive = (n: unknown): number | undefined => (typeof n === 'number' && Number.isFinite(n) && n > 0 ? n : undefined);

/** Only buyer-facing fields; no seller contact, ids or storage keys. */
export const toListingSummary = (l: ListingLean): PublicListingSummary => {
  const s: PublicListingSummary = {
    title: l.title || undefined,
    price: positive(l.price),
    listingType: l.listingType,
    rentPeriod: l.listingType === 'rent' ? l.rentPeriod : undefined,
    area: positive(l.netArea) ?? positive(l.sqft),
    beds: typeof l.beds === 'number' ? l.beds : undefined,
    baths: typeof l.baths === 'number' ? l.baths : undefined,
    floorNumber: typeof l.floorNumber === 'number' ? l.floorNumber : undefined,
    totalFloors: positive(l.totalFloors),
    propertyType: l.propertyType,
    status: l.status,
    imageUrl: l.images?.find((i) => i?.url)?.url || l.imageUrl || undefined,
    // A flag only: the hover card shows a 360° badge; the tour itself opens from the listing page.
    hasTour: effectiveTour(undefined, [{ id: '', virtualTour360Url: l.virtualTour360Url }]) ? true : undefined,
  };
  return Object.fromEntries(Object.entries(s).filter(([, v]) => v !== undefined)) as PublicListingSummary;
};

export interface PublicSceneView {
  viewKey: string;
  viewName?: string;
  viewDirection: SceneViewDirection;
  sortOrder: number;
  imageUrl: string;
  imageWidth: number;
  imageHeight: number;
  hotspots: PublicHotspot[];
}

export interface PublicSceneLegacy {
  targetType: SceneTargetType;
  imageUrl: string;
  imageWidth: number;
  imageHeight: number;
  hotspots: PublicHotspot[];
}

type LeanScene = {
  targetType: SceneTargetType;
  viewKey?: string;
  viewName?: string;
  viewDirection?: SceneViewDirection;
  sortOrder?: number;
  imageUrl: string;
  imageWidth: number;
  imageHeight: number;
  published?: { hotspots?: IHotspot[] } | null;
};

const findPublishedDevelopment = async (slug: unknown): Promise<Id> => {
  const dev = await Development.findOne({
    slug: String(slug || '').toLowerCase(),
    ...publicResidenceFilter(),
  })
    .select('_id')
    .lean();
  if (!dev) throw new NotFoundError('Development not found', { code: 'RESIDENCE_NOT_FOUND' });
  return dev._id as Id;
};

/**
 * Parse a public (targetType, targetId). `strict` (the views endpoint) 404s a
 * target that is not a live part of the development; the legacy endpoint just
 * finds no scene for it.
 */
const resolvePublicTarget = async (
  developmentId: Id,
  rawType: unknown,
  rawTargetId: unknown,
  strict: boolean
): Promise<{ targetType: SceneTargetType; targetId: Id } | null> => {
  const targetType = isBlank(rawType) ? 'development' : rawType;
  if (!isSceneTarget(targetType)) throw new ValidationError('invalid targetType', { code: 'FIELD_INVALID', field: 'targetType' });
  if (targetType === 'development') return { targetType, targetId: developmentId };
  const targetId = requireObjectId(rawTargetId, 'targetId');
  if (!strict) return { targetType, targetId };
  const model = (targetType === 'building' ? DevelopmentBuilding : DevelopmentFloor) as mongoose.Model<any>;
  const exists = await model.exists({ _id: targetId, developmentId, deletedAt: null });
  if (!exists) throw new NotFoundError('View target not found', { code: 'REF_NOT_FOUND', field: 'targetId' });
  return { targetType, targetId };
};

/**
 * The published hotspots a visitor may see, across several scenes at once
 * (one query per link type): hidden/deleted units, entities outside this
 * development and draft or missing listings are stripped.
 */
const filterPublicHotspots = async (developmentId: Id, scenes: LeanScene[]): Promise<PublicHotspot[][]> => {
  const parsed = scenes.map((s) =>
    (s.published?.hotspots ?? []).map((h) => ({ h, hex: toObjectId(h.linkId)?.toHexString() ?? null }))
  );
  const items = parsed.flat().filter((x): x is { h: IHotspot; hex: string } => !!x.hex && isLinkType(x.h.linkType));
  const byType = groupHexIds(items.map((x) => ({ linkType: x.h.linkType, hex: x.hex })));

  const visible = new Map<HotspotLinkType, Set<string>>();
  const listingSummaries = new Map<string, PublicListingSummary>();
  await Promise.all(
    [...byType.entries()].map(async ([linkType, hexes]) => {
      let docs: Array<{ _id: unknown }>;
      if (linkType === 'listing') {
        const listings = await Property.find({ _id: { $in: toOids(hexes) }, status: { $ne: 'draft' } })
          .select(LISTING_SUMMARY_FIELDS)
          .lean<ListingLean[]>();
        for (const l of listings) listingSummaries.set(String(l._id), toListingSummary(l));
        docs = listings;
      } else {
        const query: Record<string, unknown> = { _id: { $in: toOids(hexes) }, developmentId, deletedAt: null };
        if (linkType === 'unit') query.visibility = { $ne: 'hidden' };
        docs = await ENTITY_MODELS[linkType].find(query).select('_id').lean();
      }
      visible.set(linkType, new Set(docs.map((d) => String(d._id))));
    })
  );

  return parsed.map((list) =>
    list
      .filter(({ h, hex }) => !!hex && visible.get(h.linkType)?.has(hex))
      .map(({ h, hex }) => ({
        id: h.id,
        shape: h.shape,
        points: h.points,
        ...(h.label ? { label: h.label } : {}),
        linkType: h.linkType,
        linkId: encodeId(hex as string),
        z: h.z ?? 0,
        ...(h.linkType === 'listing' && listingSummaries.has(hex as string)
          ? { listing: listingSummaries.get(hex as string) }
          : {}),
      }))
  );
};

const PUBLIC_SCENE_FIELDS =
  'targetType viewKey viewName viewDirection sortOrder imageUrl imageWidth imageHeight published.hotspots';

const publishedScenesOf = (developmentId: Id, targetType: SceneTargetType, targetId: Id) =>
  DevelopmentScene.find({
    developmentId,
    targetType,
    targetId,
    deletedAt: null,
    published: { $ne: null },
  })
    .select(PUBLIC_SCENE_FIELDS)
    .sort({ sortOrder: 1, viewKey: 1 })
    .lean<LeanScene[]>();

/** GET /api/developments/:slug/views — every published view of a target. */
export const listPublicViews = async (
  slug: unknown,
  query: { targetType?: unknown; targetId?: unknown }
): Promise<PublicSceneView[]> => {
  const developmentId = await findPublishedDevelopment(slug);
  const target = await resolvePublicTarget(developmentId, query.targetType, query.targetId, true);
  const scenes = await publishedScenesOf(developmentId, target!.targetType, target!.targetId);
  const hotspots = await filterPublicHotspots(developmentId, scenes);
  return scenes.map((s, i) => ({
    viewKey: s.viewKey ?? DEFAULT_SCENE_VIEW_KEY,
    ...(s.viewName ? { viewName: s.viewName } : {}),
    viewDirection: s.viewDirection ?? 'front',
    sortOrder: s.sortOrder ?? 0,
    imageUrl: s.imageUrl,
    imageWidth: s.imageWidth,
    imageHeight: s.imageHeight,
    hotspots: hotspots[i],
  }));
};

/**
 * GET /api/developments/:slug/scene (legacy, single view): the 'main' view of
 * the target, else its first published view by sortOrder. Same filtering.
 */
export const getPublishedScene = async (
  slug: unknown,
  query: { targetType?: unknown; targetId?: unknown }
): Promise<PublicSceneLegacy | null> => {
  const developmentId = await findPublishedDevelopment(slug);
  const target = await resolvePublicTarget(developmentId, query.targetType, query.targetId, false);
  const scenes = await publishedScenesOf(developmentId, target!.targetType, target!.targetId);
  const scene = scenes.find((s) => (s.viewKey ?? DEFAULT_SCENE_VIEW_KEY) === DEFAULT_SCENE_VIEW_KEY) ?? scenes[0];
  if (!scene) return null;
  const [hotspots] = await filterPublicHotspots(developmentId, [scene]);
  return {
    targetType: scene.targetType,
    imageUrl: scene.imageUrl,
    imageWidth: scene.imageWidth,
    imageHeight: scene.imageHeight,
    hotspots,
  };
};
