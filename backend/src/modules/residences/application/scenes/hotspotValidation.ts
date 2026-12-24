import { type IHotspot } from '../../infrastructure/models/DevelopmentScene';
import DevelopmentUnit from '../../infrastructure/models/DevelopmentUnit';
import { Property } from '../../../properties/models';
import { Agency } from '../../../agencies/models';
import type { IUser } from '../../../users/models';
import { encodeId } from '../../../../shared/utils/idObfuscation';
import { HOTSPOT_SHAPES, HOTSPOT_LINK_TYPES, MAX_HOTSPOTS_PER_SCENE, MAX_POINTS_PER_SCENE, type HotspotLinkType, type HotspotShape } from '../../domain/developments';
import { validateHotspotGeometry, type HotspotGeometryError } from '../../domain/hotspotGeometry';
import { toObjectId } from '../developmentRefs';
import { ValidationError } from '../developmentService';
import { ENTITY_MODELS, type Id, groupHexIds, isLinkType, toOids } from './sceneShared';

export const MAX_HOTSPOT_ID_LENGTH = 64;

export const MAX_HOTSPOT_LABEL_LENGTH = 80;

/**
 * One rejected hotspot. Mirrors the frontend `HotspotIssue`; `field` names the
 * offending property for the editor. `invalid_id` / `invalid_label` cover the
 * id and label rules, which the frontend union does not list yet.
 */
export type HotspotIssueCode =
  | HotspotGeometryError
  | 'invalid_link_type'
  | 'missing_link'
  | 'link_not_found'
  | 'invalid_shape'
  | 'too_many_hotspots'
  | 'invalid_id'
  | 'invalid_label';

export interface HotspotIssue {
  index: number;
  hotspotId?: string;
  field: string;
  code: HotspotIssueCode;
  message: string;
}

/** 400 { message, errors: HotspotIssue[] } via sendServiceError. */
export class HotspotValidationError extends Error {
  readonly statusCode = 400;
  constructor(public readonly errors: HotspotIssue[]) {
    super(`${errors.length} hotspot issue${errors.length === 1 ? '' : 's'} must be fixed`);
    this.name = 'HotspotValidationError';
  }
}

const isShape = (v: unknown): v is HotspotShape =>
  typeof v === 'string' && (HOTSPOT_SHAPES as readonly string[]).includes(v);

const GEOMETRY_MESSAGES: Record<HotspotGeometryError, string> = {
  non_finite: 'Points must be [x, y] pairs of finite numbers',
  out_of_bounds: 'Every point must lie inside the image (0–1)',
  invalid_rect: 'A rectangle needs exactly two opposite corners',
  too_few_points: 'A polygon needs at least 3 points',
  too_many_points: 'A polygon has too many points',
  duplicate_points: 'A polygon has duplicate points',
  zero_area: 'The region is too small',
  self_intersecting: 'The polygon crosses itself',
};

type LinkCheck = 'draft' | 'publish';

interface ValidateContext {
  developmentId: Id;
  /** The caller — new listing links must be listings they control (or attached here). */
  user?: IUser;
  /** Listing ids (hex) already accepted on this scene; they only need to still exist. */
  grandfatheredListingIds?: Set<string>;
  mode: LinkCheck;
}

interface PendingLink {
  index: number;
  hotspotId: string;
  linkType: HotspotLinkType;
  hex: string;
}

/** The listing ids (hex) among `hexes` that are attached to a live unit of this development. */
const listingsAttachedHere = async (developmentId: Id, hexes: string[]): Promise<Set<string>> => {
  if (hexes.length === 0) return new Set();
  const units = await DevelopmentUnit.find({
    developmentId,
    deletedAt: null,
    listingIds: { $in: toOids(hexes) },
  })
    .select('listingIds')
    .lean();
  const wanted = new Set(hexes);
  const attached = new Set<string>();
  for (const u of units) {
    for (const id of u.listingIds ?? []) if (wanted.has(String(id))) attached.add(String(id));
  }
  return attached;
};

/**
 * Batched form of developmentListingService.callerControlsListing: the caller
 * is the seller, or owns/admins the agency that created the listing.
 */
const listingsControlledBy = async (
  user: IUser,
  properties: Array<{ _id: unknown; sellerId?: unknown; createdByAgencyId?: unknown }>
): Promise<Set<string>> => {
  const userId = String(user._id);
  const controlled = new Set<string>();
  const agencyIds = new Set<string>();
  for (const p of properties) {
    if (String(p.sellerId) === userId) controlled.add(String(p._id));
    else if (p.createdByAgencyId) agencyIds.add(String(p.createdByAgencyId));
  }
  if (agencyIds.size === 0) return controlled;
  const agencies = await Agency.find({ _id: { $in: toOids(agencyIds) } })
    .select('ownerId admins')
    .lean();
  const managed = new Set(
    agencies
      .filter(
        (a) => String(a.ownerId) === userId || (a.admins ?? []).some((admin) => String(admin) === userId)
      )
      .map((a) => String(a._id))
  );
  for (const p of properties) {
    if (p.createdByAgencyId && managed.has(String(p.createdByAgencyId))) controlled.add(String(p._id));
  }
  return controlled;
};

/** Hex ids (per link type) that the editor is allowed to link to. One query per type. */
const resolveAllowedLinks = async (
  pending: PendingLink[],
  ctx: ValidateContext
): Promise<Map<HotspotLinkType, Set<string>>> => {
  const allowed = new Map<HotspotLinkType, Set<string>>();
  const byType = groupHexIds(pending);

  await Promise.all(
    [...byType.entries()].map(async ([linkType, hexes]) => {
      if (linkType !== 'listing') {
        const docs = await ENTITY_MODELS[linkType]
          .find({ _id: { $in: toOids(hexes) }, developmentId: ctx.developmentId, deletedAt: null })
          .select('_id')
          .lean();
        allowed.set(linkType, new Set(docs.map((d: { _id: unknown }) => String(d._id))));
        return;
      }

      const properties = await Property.find({ _id: { $in: toOids(hexes) } })
        .select('_id sellerId createdByAgencyId')
        .lean();
      const existing = properties.map((p) => String(p._id));
      if (ctx.mode === 'publish') {
        // Every draft link was authorized when it was saved; publishing only
        // proves the listing still exists.
        allowed.set('listing', new Set(existing));
        return;
      }
      const ok = new Set<string>();
      const needsCheck = properties.filter((p) => {
        if (ctx.grandfatheredListingIds?.has(String(p._id))) {
          ok.add(String(p._id));
          return false;
        }
        return true;
      });
      if (needsCheck.length > 0) {
        const [attached, controlled] = await Promise.all([
          listingsAttachedHere(ctx.developmentId, needsCheck.map((p) => String(p._id))),
          ctx.user ? listingsControlledBy(ctx.user, needsCheck) : Promise.resolve(new Set<string>()),
        ]);
        for (const p of needsCheck) {
          const id = String(p._id);
          if (attached.has(id) || controlled.has(id)) ok.add(id);
        }
      }
      allowed.set('listing', ok);
    })
  );
  return allowed;
};

/**
 * Validate an editor's hotspot array. Geometry is REJECTED, never clamped.
 * Returns the normalised hotspots (linkId encoded) or throws a
 * HotspotValidationError listing every issue.
 */
export const validateHotspots = async (raw: unknown, ctx: ValidateContext): Promise<IHotspot[]> => {
  if (!Array.isArray(raw)) throw new ValidationError('hotspots must be an array', { code: 'FIELD_INVALID', field: 'hotspots' });
  if (raw.length > MAX_HOTSPOTS_PER_SCENE) {
    throw new HotspotValidationError([
      {
        index: MAX_HOTSPOTS_PER_SCENE,
        field: 'hotspots',
        code: 'too_many_hotspots',
        message: `A view can hold at most ${MAX_HOTSPOTS_PER_SCENE} regions`,
      },
    ]);
  }

  const totalPoints = raw.reduce<number>((n, item) => {
    const pts = item && typeof item === 'object' ? (item as { points?: unknown }).points : undefined;
    return n + (Array.isArray(pts) ? pts.length : 0);
  }, 0);
  if (totalPoints > MAX_POINTS_PER_SCENE) {
    throw new HotspotValidationError([
      {
        index: 0,
        field: 'points',
        code: 'too_many_hotspots',
        message: `A view can hold at most ${MAX_POINTS_PER_SCENE} points in total`,
      },
    ]);
  }

  const issues: HotspotIssue[] = [];
  const clean: Array<IHotspot | null> = [];
  const pending: PendingLink[] = [];
  const seenIds = new Set<string>();

  raw.forEach((item, index) => {
    const o = (item && typeof item === 'object' && !Array.isArray(item) ? item : {}) as Record<string, unknown>;
    const hotspotId = typeof o.id === 'string' ? o.id.trim() : '';
    const ref = hotspotId ? { hotspotId: hotspotId.slice(0, MAX_HOTSPOT_ID_LENGTH) } : {};
    const issue = (field: string, code: HotspotIssueCode, message: string) =>
      issues.push({ index, ...ref, field, code, message });
    const before = issues.length;

    if (!hotspotId || hotspotId.length > MAX_HOTSPOT_ID_LENGTH) {
      issue('id', 'invalid_id', `Region id must be 1–${MAX_HOTSPOT_ID_LENGTH} characters`);
    } else if (seenIds.has(hotspotId)) {
      issue('id', 'invalid_id', 'Region id is used twice in this view');
    } else {
      seenIds.add(hotspotId);
    }

    let label: string | undefined;
    if (o.label !== undefined && o.label !== null) {
      if (typeof o.label !== 'string' || o.label.trim().length > MAX_HOTSPOT_LABEL_LENGTH) {
        issue('label', 'invalid_label', `Label must be text of at most ${MAX_HOTSPOT_LABEL_LENGTH} characters`);
      } else {
        label = o.label.trim() || undefined;
      }
    }

    const shape = o.shape;
    if (!isShape(shape)) {
      issue('shape', 'invalid_shape', `Shape must be one of: ${HOTSPOT_SHAPES.join(', ')}`);
    } else {
      const geometry = validateHotspotGeometry(shape, o.points);
      if (!geometry.isValid && geometry.error) issue('points', geometry.error, GEOMETRY_MESSAGES[geometry.error]);
    }

    const linkType = o.linkType;
    let hex: string | null = null;
    if (!isLinkType(linkType)) {
      issue('linkType', 'invalid_link_type', `Link type must be one of: ${HOTSPOT_LINK_TYPES.join(', ')}`);
    } else if (typeof o.linkId !== 'string' || !o.linkId.trim()) {
      issue('linkId', 'missing_link', 'Choose what this region links to');
    } else {
      const oid = toObjectId(o.linkId);
      if (!oid) issue('linkId', 'link_not_found', 'The linked item does not exist in this development');
      else hex = oid.toHexString();
    }

    if (issues.length > before) {
      clean.push(null);
      return;
    }
    if (hex && isLinkType(linkType)) pending.push({ index, hotspotId, linkType, hex });
    clean.push({
      id: hotspotId,
      shape: shape as HotspotShape,
      points: (o.points as number[][]).map((p) => [p[0], p[1]]),
      ...(label ? { label } : {}),
      linkType: linkType as HotspotLinkType,
      linkId: hex ? encodeId(hex) : '',
      z: typeof o.z === 'number' && Number.isFinite(o.z) ? o.z : 0,
    });
  });

  if (pending.length > 0) {
    const allowed = await resolveAllowedLinks(pending, ctx);
    for (const p of pending) {
      if (!allowed.get(p.linkType)?.has(p.hex)) {
        issues.push({
          index: p.index,
          hotspotId: p.hotspotId,
          field: 'linkId',
          code: 'link_not_found',
          message:
            p.linkType === 'listing'
              ? 'The linked listing does not exist, or you cannot link it'
              : `The linked ${p.linkType} does not exist in this development`,
        });
      }
    }
  }

  if (issues.length > 0) {
    issues.sort((a, b) => a.index - b.index);
    throw new HotspotValidationError(issues);
  }
  return clean as IHotspot[];
};
