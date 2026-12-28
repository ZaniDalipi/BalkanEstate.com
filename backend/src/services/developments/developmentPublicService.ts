/**
 * Public (buyer-facing) projections of a published development.
 *
 * Everything that leaves through /api/developments/:slug… is built here so the
 * rules live in one place:
 *  - only published, live developments; hidden units do not exist;
 *  - availability is EFFECTIVE (unit ∧ attached listings), resolved with ONE
 *    batched Property status lookup;
 *  - `on_request` prices are stripped, internal fields and storage keys are
 *    never sent, and only non-draft listing ids are exposed (encoded).
 */
import mongoose from 'mongoose';
import Development, { IDevelopment } from '../../models/Development';
import DevelopmentBuilding from '../../models/DevelopmentBuilding';
import DevelopmentFloor from '../../models/DevelopmentFloor';
import DevelopmentScene from '../../models/DevelopmentScene';
import DevelopmentEntrance, { IDevelopmentEntrance } from '../../models/DevelopmentEntrance';
import DevelopmentUnit, { IDevelopmentUnit } from '../../models/DevelopmentUnit';
import Property from '../../models/Property';
import { encodeId } from '../../utils/idObfuscation';
import { NotFoundError } from './developmentListingService';
import { linkMaps } from './unitLinks';
import { toObjectId } from './developmentRefs';
import { resolveEffectiveAvailability } from './unitAvailability';
import { publicResidenceFilter } from './billing/publicResidenceFilter';
import { effectiveTour } from './unitTour';
import { publicTourRooms } from '../../modules/virtualTours/domain/tourRooms';
import { listingCover, listingPhotoSpot, listingPlans, listingUnitFacts, type ListingFactsSource, type ListingMediaSource } from './unitListingMedia';
import { isPropertyImageTag } from '../../config/propertyImageTags';
import { loadOwnerAgency, resolveCompany } from './residenceCompany';
import { loadLinkedBusiness } from './builderBusiness';

const LIVE = { $exists: false } as const;

/** A unit buyers may see: not deleted and not hidden (legacy units are public). */
export const visibleUnitFilter = (developmentId: mongoose.Types.ObjectId) => ({
  developmentId,
  deletedAt: LIVE,
  visibility: { $ne: 'hidden' },
});

/** The published, live development for a slug, or a 404. */
export const loadPublishedDevelopment = async (rawSlug: unknown): Promise<IDevelopment> => {
  const slug = String(rawSlug ?? '').toLowerCase().trim();
  const development = slug
    ? await Development.findOne({ slug, ...publicResidenceFilter() })
    : null;
  if (!development) throw new NotFoundError('Development not found', { code: 'RESIDENCE_NOT_FOUND' });
  return development;
};

const DEVELOPMENT_PRIVATE_FIELDS = [
  'ownerId',
  'agencyId',
  'coverImagePublicId',
  'coverMediaId',
  'deletedAt',
  // Residence Pass state is the owner's business, not the buyer's.
  'billing',
  'visibleUntil',
] as const;

/** The development as buyers see it — no ownership, storage keys or media ids. */
export const toPublicDevelopment = (development: IDevelopment): Record<string, unknown> => {
  const json = development.toJSON() as Record<string, unknown>;
  for (const f of DEVELOPMENT_PRIVATE_FIELDS) delete json[f];
  json.allowUnitInquiries = development.allowUnitInquiries !== false;
  json.builder = publicBuilder(development.builder);
  if (!json.builder) delete json.builder;
  // Gallery photos without their storage keys.
  json.gallery = (development.gallery ?? []).map(({ url, width, height }) => ({ url, ...(width ? { width } : {}), ...(height ? { height } : {}) }));
  return json;
};

/**
 * A photo for each residence in a list: its cover, else its first gallery
 * photo, else the first published picture of the whole residence (the
 * explorer view), so cards never stay blank when the owner skipped the cover.
 */
export const listPreviewImages = async (developments: IDevelopment[]): Promise<Map<string, string>> => {
  const out = new Map<string, string>();
  const missing: mongoose.Types.ObjectId[] = [];
  for (const d of developments) {
    const photo = d.coverImage || d.gallery?.[0]?.url;
    if (photo) out.set(String(d._id), photo);
    else missing.push(d._id as mongoose.Types.ObjectId);
  }
  if (missing.length === 0) return out;
  const scenes = await DevelopmentScene.find({ developmentId: { $in: missing }, targetType: 'development', deletedAt: null, published: { $exists: true } })
    .sort({ sortOrder: 1, createdAt: 1 })
    .select('developmentId imageUrl')
    .lean();
  for (const s of scenes) if (s.imageUrl && !out.has(String(s.developmentId))) out.set(String(s.developmentId), s.imageUrl);
  return out;
};

/** The builder as buyers see it: only once it has a name, and without storage keys. */
const publicBuilder = (b: IDevelopment['builder']): Record<string, unknown> | undefined => {
  if (!b?.name) return undefined;
  const plain = JSON.parse(JSON.stringify(b)) as Record<string, unknown>;
  for (const kind of ['logo', 'banner'] as const) {
    const img = b[kind];
    if (img?.url) plain[kind] = { url: img.url };
    else delete plain[kind];
  }
  delete plain._id;
  // The Business Directory link is internal (buyers get the company's page address instead).
  delete plain.businessListingId;
  const socials = plain.socials as Record<string, unknown> | undefined;
  if (!socials || Object.values(socials).every((v) => !v)) delete plain.socials;
  return plain;
};

type ListingLite = { _id: mongoose.Types.ObjectId; status?: string; virtualTour360Url?: string } & ListingMediaSource & ListingFactsSource;

/** What a unit needs from each listing: its status, tour, cover, floor plans and figures. */
const LISTING_LITE_SELECT = 'status virtualTour360Url imageUrl floorplanUrl floorplans listingType price isNegotiable beds baths sqft netArea grossArea';

/** One batched status lookup for every listing attached to the given units. */
const loadListingStatuses = async (units: IDevelopmentUnit[]): Promise<Map<string, ListingLite>> => {
  const ids = Array.from(new Set(units.flatMap((u) => (u.listingIds ?? []).map(String)))).map(
    (id) => new mongoose.Types.ObjectId(id)
  );
  if (ids.length === 0) return new Map();
  const rows = (await Property.find({ _id: { $in: ids } }).select(LISTING_LITE_SELECT).lean()) as ListingLite[];
  return new Map(rows.map((r) => [String(r._id), r]));
};

/** Unit fields that never leave the dashboard. */
const UNIT_PRIVATE_FIELDS = [
  'visibility',
  'priceVisibility',
  'mediaIds',
  'floorplanMediaId',
  'parkingRefs',
  'storageRefs',
  'deletedAt',
] as const;
/** Heavier fields only the unit detail endpoint returns. */
const UNIT_DETAIL_FIELDS = ['description', 'gallery', 'floorplan'] as const;

const stripImage = (img: unknown): Record<string, unknown> | undefined => {
  if (!img || typeof img !== 'object') return undefined;
  const { url, width, height, floorplanSpot } = img as Record<string, unknown>;
  if (typeof url !== 'string' || !url) return undefined;
  return { url, ...(width ? { width } : {}), ...(height ? { height } : {}), ...(floorplanSpot ? { floorplanSpot } : {}) };
};

interface UnitContext {
  listings: Map<string, ListingLite>;
  buildingName: Map<string, string>;
  /** Entrance names, for "Entrance A" on the apartment. */
  entranceName?: Map<string, string>;
  floorById: Map<string, { label: string; level: number }>;
  /** Units sold together, among the units being shown (see unitLinks). */
  links?: ReturnType<typeof linkMaps>;
}

/** An entrance for buyers: its name, kind, access and note, and the homes it serves. */
export const toPublicEntrance = (e: IDevelopmentEntrance, stats?: { units: number; available: number }): Record<string, unknown> => {
  const json = e.toJSON() as Record<string, unknown>;
  delete json.deletedAt;
  delete json.developmentId;
  json.kind = e.kind ?? 'main';
  json.accessible = !!e.accessible;
  json.stats = stats ?? { units: 0, available: 0 };
  return json;
};

/** Project one visible unit for the public. */
export const toPublicUnit = (
  unit: IDevelopmentUnit,
  ctx: UnitContext,
  opts: { detail?: boolean } = {}
): Record<string, unknown> => {
  const json = unit.toJSON() as Record<string, unknown>;
  for (const f of UNIT_PRIVATE_FIELDS) delete json[f];

  // Only listings that exist and are not drafts are public.
  const attached = (unit.listingIds ?? [])
    .map((id) => ctx.listings.get(String(id)))
    .filter((l): l is ListingLite => !!l && l.status !== 'draft');
  const effective = resolveEffectiveAvailability(
    unit.availability,
    attached.map((l) => l.status)
  );
  const publicIds = attached.map((l) => String(l._id));
  const primary =
    unit.primaryListingId && publicIds.includes(String(unit.primaryListingId))
      ? String(unit.primaryListingId)
      : publicIds[0];

  json.listingIds = publicIds.map(encodeId);
  if (primary) json.primaryListingId = encodeId(primary);
  else delete json.primaryListingId;
  json.hasListing = publicIds.length > 0;
  // Its own 360° tour, else the tour of its public listing (the primary one first).
  const tour = effectiveTour(
    unit.virtualTourUrl,
    attached.map((l) => ({ id: String(l._id), virtualTour360Url: l.virtualTour360Url })),
    primary
  );
  if (tour) {
    json.virtualTourUrl = tour.url;
    json.tourSource = tour.source;
  } else delete json.virtualTourUrl;
  // Rooms uploaded as 360° pictures: how many in lists, the rooms themselves in the detail.
  delete json.tourRooms;
  const rooms = publicTourRooms(unit.tourRooms);
  if (rooms.length) json.tourRoomCount = rooms.length;
  if (rooms.length && opts.detail) json.tourRooms = rooms;
  json.availability = effective.availability;
  json.availabilitySource = effective.source;
  // Only links between visible units: a hidden spot's id never leaves the server.
  const id = String(unit._id);
  json.linkedUnitIds = (ctx.links?.comesWith.get(id) ?? []).map(encodeId);
  json.soldWithUnitIds = (ctx.links?.soldWith.get(id) ?? []).map(encodeId);

  // The linked (primary) listing is authoritative for the apartment's figures:
  // its beds, baths, area and, for a sale, its price replace the unit's own.
  const primaryListing = primary ? ctx.listings.get(primary) : undefined;
  const facts = listingUnitFacts(primaryListing);
  if (facts.beds !== undefined) json.beds = facts.beds;
  if (facts.baths !== undefined) json.baths = facts.baths;
  if (facts.area) {
    json.totalArea = facts.area.totalArea;
    if (facts.area.netArea) json.netArea = facts.area.netArea;
    else delete json.netArea;
    if (facts.area.grossArea) json.grossArea = facts.area.grossArea;
    else delete json.grossArea;
  }
  if (facts.price) {
    // The listing publishes its price anyway, so the unit shows it too.
    json.price = facts.price;
    json.currency = 'EUR';
    const area = (json.totalArea ?? json.netArea ?? json.grossArea) as number | undefined;
    if (area && area > 0) json.pricePerSqm = Math.round(facts.price / area);
    else delete json.pricePerSqm;
  }
  if (facts.beds !== undefined || facts.baths !== undefined || facts.area || facts.price || facts.priceWithheld) json.factsSource = 'listing';

  // A listing "by negotiation" shows no price: the unit says "Price on request".
  const onRequest = !!facts.priceWithheld || (!facts.price && unit.priceVisibility === 'on_request');
  json.priceOnRequest = onRequest;
  // Say it as the listing does: "By negotiation", not "Price on request".
  if (facts.priceWithheld) json.priceNegotiable = true;
  if (onRequest) {
    delete json.price;
    delete json.pricePerSqm;
  }

  const floor = ctx.floorById.get(String(unit.floorId));
  json.buildingName = ctx.buildingName.get(String(unit.buildingId)) ?? null;
  json.entranceName = unit.entranceId ? ctx.entranceName?.get(String(unit.entranceId)) ?? null : null;
  json.floorLabel = floor?.label ?? null;
  json.floorLevel = floor?.level ?? null;

  for (const f of UNIT_DETAIL_FIELDS) delete json[f];
  // The floor plan is small (one URL) and the explorer's hover card previews it,
  // so the list carries it too; description and gallery stay detail-only.
  // A unit with no plan or photo of its own shows its listing's: the plan
  // (every floor of it in the detail) and, on its card, the listing's cover.
  const floorplan = stripImage(unit.floorplan);
  const borrowedPlans = floorplan ? [] : listingPlans(primaryListing);
  if (floorplan) {
    json.floorplan = floorplan;
    json.floorplanSource = 'unit';
  } else if (borrowedPlans.length) {
    json.floorplan = { url: borrowedPlans[0].url };
    json.floorplanSource = 'listing';
    if (opts.detail) json.floorplans = borrowedPlans;
  }
  const ownCover = (unit.gallery ?? []).find((g) => typeof g?.url === 'string' && g.url)?.url;
  const cover = ownCover ?? listingCover(primaryListing);
  if (cover) json.coverUrl = cover;
  if (opts.detail) {
    if (typeof unit.description === 'string' && unit.description) json.description = unit.description;
    json.gallery = (unit.gallery ?? []).map(stripImage).filter(Boolean);
  }
  return json;
};

const loadStructureMaps = async (developmentId: mongoose.Types.ObjectId) => {
  const [buildings, floors, entrances] = await Promise.all([
    DevelopmentBuilding.find({ developmentId, deletedAt: LIVE }).sort({ order: 1 }),
    DevelopmentFloor.find({ developmentId, deletedAt: LIVE }).sort({ order: 1 }),
    DevelopmentEntrance.find({ developmentId, deletedAt: LIVE }).sort({ order: 1 }),
  ]);
  return {
    buildings,
    floors,
    entrances,
    buildingName: new Map(buildings.map((b) => [String(b._id), b.name])),
    entranceName: new Map(entrances.map((e) => [String(e._id), e.name])),
    floorById: new Map(floors.map((f) => [String(f._id), { label: f.label, level: f.level }])),
  };
};

/**
 * Floors with at least one published picture: the explorer's floor picker
 * opens those on their picture. Same rule as the public views (published,
 * not deleted), so a draft never shows through.
 */
const floorsWithPublishedViews = async (developmentId: mongoose.Types.ObjectId): Promise<Set<string>> => {
  const ids = await DevelopmentScene.distinct('targetId', { developmentId, targetType: 'floor', deletedAt: null, published: { $ne: null } });
  return new Set(ids.map(String));
};

/** GET /:slug → { development, buildings (with stats), floors } */
export const getPublicDevelopmentDetail = async (slug: unknown) => {
  const development = await loadPublishedDevelopment(slug);
  const developmentId = development._id as mongoose.Types.ObjectId;
  // The company behind it: its linked business, else the builder typed, else the publishing agency.
  const needsAgency = !development.builder?.name?.trim();
  const [{ buildings, floors, entrances }, units, floorsWithViews, ownerAgency, business] = await Promise.all([
    loadStructureMaps(developmentId),
    DevelopmentUnit.find(visibleUnitFilter(developmentId)).select(
      'buildingId entranceId availability listingIds primaryListingId virtualTourUrl tourRooms.id'
    ),
    floorsWithPublishedViews(developmentId),
    needsAgency ? loadOwnerAgency(development) : Promise.resolve(null),
    loadLinkedBusiness(development),
  ]);
  const listings = await loadListingStatuses(units);

  const stats = new Map<string, { units: number; available: number; withTour: number }>();
  const entranceStats = new Map<string, { units: number; available: number }>();
  for (const u of units) {
    const key = String(u.buildingId);
    const s = stats.get(key) ?? { units: 0, available: 0, withTour: 0 };
    s.units += 1;
    const statuses = (u.listingIds ?? []).map((id) => listings.get(String(id))?.status);
    const isAvailable = resolveEffectiveAvailability(u.availability, statuses).availability === 'available';
    if (isAvailable) s.available += 1;
    if (u.entranceId) {
      const es = entranceStats.get(String(u.entranceId)) ?? { units: 0, available: 0 };
      es.units += 1;
      if (isAvailable) es.available += 1;
      entranceStats.set(String(u.entranceId), es);
    }
    const publicListings = (u.listingIds ?? [])
      .map((id) => listings.get(String(id)))
      .filter((l): l is ListingLite => !!l && l.status !== 'draft')
      .map((l) => ({ id: String(l._id), virtualTour360Url: l.virtualTour360Url }));
    if (u.tourRooms?.length || effectiveTour(u.virtualTourUrl, publicListings, u.primaryListingId ? String(u.primaryListingId) : undefined)) s.withTour += 1;
    stats.set(key, s);
  }

  const publicDevelopment = toPublicDevelopment(development);
  const company = resolveCompany(publicDevelopment.builder as Record<string, unknown> | undefined, business, ownerAgency);
  if (company) publicDevelopment.builder = company;
  return {
    development: publicDevelopment,
    buildings: buildings.map((b) => {
      const json = b.toJSON() as Record<string, unknown>;
      delete json.coverMediaId;
      delete json.facadeMediaId;
      delete json.deletedAt;
      json.stats = stats.get(String(b._id)) ?? { units: 0, available: 0, withTour: 0 };
      return json;
    }),
    floors: floors.map((f) => {
      const json = f.toJSON() as Record<string, unknown>;
      delete json.floorplanMediaId;
      delete json.deletedAt;
      json.hasViews = floorsWithViews.has(String(f._id));
      return json;
    }),
    entrances: entrances.map((e) => toPublicEntrance(e, entranceStats.get(String(e._id)))),
  };
};

/** GET /:slug/units → { units, summary } */
export const listPublicUnits = async (slug: unknown) => {
  const development = await loadPublishedDevelopment(slug);
  const developmentId = development._id as mongoose.Types.ObjectId;
  const [maps, units] = await Promise.all([
    loadStructureMaps(developmentId),
    DevelopmentUnit.find(visibleUnitFilter(developmentId))
      .collation({ locale: 'en', numericOrdering: true })
      .sort({ buildingId: 1, unitNumber: 1 }),
  ]);
  const listings = await loadListingStatuses(units);
  const ctx: UnitContext = { listings, buildingName: maps.buildingName, entranceName: maps.entranceName, floorById: maps.floorById, links: linkMaps(units) };
  const projected = units.map((u) => toPublicUnit(u, ctx));

  // Price range over publicly priced units only, as buyers see them (a linked listing's price included).
  const priced = projected.filter((u) => !u.priceOnRequest && typeof u.price === 'number' && u.price > 0);
  const prices = priced.map((u) => u.price as number);
  const summary = {
    total: projected.length,
    available: projected.filter((u) => u.availability === 'available').length,
    priceMin: prices.length ? Math.min(...prices) : null,
    priceMax: prices.length ? Math.max(...prices) : null,
    currency: (priced[0]?.currency as string | undefined) ?? 'EUR',
  };
  return { units: projected, summary };
};

const LISTING_PUBLIC_SELECT =
  'title imageUrl images price listingType beds baths sqft netArea grossArea createdByName createdByAgencyName status isNegotiable virtualTour360Url floorplanUrl floorplans';

/** Most listing photos a unit shows. */
const MAX_UNIT_LISTING_PHOTOS = 35;

/** GET /:slug/units/:unitId → { unit, development, listings } */
export const getPublicUnitDetail = async (slug: unknown, rawUnitId: unknown) => {
  const development = await loadPublishedDevelopment(slug);
  const developmentId = development._id as mongoose.Types.ObjectId;
  const unitId = toObjectId(rawUnitId);
  if (!unitId) throw new NotFoundError('Unit not found', { code: 'UNIT_NOT_FOUND' });
  const unit = await DevelopmentUnit.findOne({ _id: unitId, ...visibleUnitFilter(developmentId) });
  if (!unit) throw new NotFoundError('Unit not found', { code: 'UNIT_NOT_FOUND' });

  // Visible units sold together with this one, either way round.
  const related = await DevelopmentUnit.find({
    ...visibleUnitFilter(developmentId),
    $or: [{ _id: { $in: unit.linkedUnitIds ?? [] } }, { linkedUnitIds: unit._id }],
  });
  const [maps, listingDocs, relatedListings] = await Promise.all([
    loadStructureMaps(developmentId),
    (unit.listingIds ?? []).length
      ? Property.find({ _id: { $in: unit.listingIds }, status: { $ne: 'draft' } })
          .select(LISTING_PUBLIC_SELECT)
          .limit(20)
          .lean()
      : Promise.resolve([]),
    loadListingStatuses(related),
  ]);
  const listings = new Map<string, ListingLite>(
    listingDocs.map((l) => [
      String(l._id),
      {
        _id: l._id as mongoose.Types.ObjectId,
        status: l.status,
        virtualTour360Url: l.virtualTour360Url,
        imageUrl: l.imageUrl,
        images: l.images,
        floorplanUrl: l.floorplanUrl,
        floorplans: l.floorplans,
        listingType: l.listingType,
        price: l.price,
        isNegotiable: l.isNegotiable,
        beds: l.beds,
        baths: l.baths,
        sqft: l.sqft,
        netArea: l.netArea,
        grossArea: l.grossArea,
      },
    ])
  );
  const links = linkMaps([unit, ...related]);
  const ctx: UnitContext = { listings, buildingName: maps.buildingName, entranceName: maps.entranceName, floorById: maps.floorById, links };
  const relatedCtx: UnitContext = { ...ctx, listings: relatedListings };
  const comesWith = new Set(links.comesWith.get(String(unit._id)) ?? []);

  // Primary first, then the order they were attached.
  const order = (unit.listingIds ?? []).map(String);
  const primary = String(unit.primaryListingId ?? '');
  const sorted = [...listingDocs].sort((a, b) => {
    const ka = String(a._id) === primary ? -1 : order.indexOf(String(a._id));
    const kb = String(b._id) === primary ? -1 : order.indexOf(String(b._id));
    return ka - kb;
  });

  return {
    unit: toPublicUnit(unit, ctx, { detail: true }),
    /** Parking spots / storage rooms it comes with, and the units it is sold with. */
    companions: related.map((u) => ({
      relation: comesWith.has(String(u._id)) ? 'comes_with' : 'sold_with',
      unit: toPublicUnit(u, relatedCtx),
    })),
    development: {
      name: development.name,
      slug: development.slug,
      city: development.city,
      country: development.country,
      allowUnitInquiries: development.allowUnitInquiries !== false,
    },
    listings: sorted.slice(0, 10).map((l) => ({
      id: encodeId(String(l._id)),
      title: l.title,
      imageUrl: l.imageUrl,
      images: (Array.isArray(l.images) ? l.images : [])
        .filter((img) => img && typeof img.url === 'string')
        .slice(0, MAX_UNIT_LISTING_PHOTOS)
        // The room tag (living_room, kitchen…) labels the photo in the apartment showcase; only known tags go out.
        // Its place on the listing's plan goes too, for when the unit shows that plan.
        .map((img) => {
          const spot = listingPhotoSpot(img.floorplanSpot);
          return { url: img.url, ...(isPropertyImageTag(img.tag) ? { tag: img.tag } : {}), ...(spot ? { floorplanSpot: spot } : {}) };
        }),
      price: l.price,
      listingType: l.listingType,
      beds: l.beds,
      baths: l.baths,
      sqft: l.sqft,
      createdByName: l.createdByName,
      createdByAgencyName: l.createdByAgencyName,
      status: l.status,
      isNegotiable: l.isNegotiable ?? false,
    })),
  };
};

export interface ListingResidence {
  name: string;
  slug: string;
  city: string;
  /** Present when the listing sits on a visible apartment. */
  unit?: { id: string; unitNumber: string; buildingName?: string; floorLabel?: string; hasTourRooms?: boolean };
}

/**
 * "Part of <residence>" for a listing's detail page: the published residence
 * the listing is attached to and, when visible, its apartment. Null for a
 * draft listing, an unpublished or deleted residence, or no attachment.
 */
export const getListingResidence = async (rawListingId: unknown): Promise<ListingResidence | null> => {
  const listingId = toObjectId(rawListingId);
  if (!listingId) return null;
  const listing = await Property.findById(listingId).select('status developmentId unitId').lean();
  if (!listing?.developmentId || listing.status === 'draft') return null;
  const development = await Development.findOne({ _id: listing.developmentId, ...publicResidenceFilter() })
    .select('name slug city')
    .lean();
  if (!development) return null;
  const residence: ListingResidence = { name: development.name, slug: development.slug, city: development.city };
  if (listing.unitId) {
    const unit = await DevelopmentUnit.findOne({ _id: listing.unitId, ...visibleUnitFilter(development._id as mongoose.Types.ObjectId) })
      .select('unitNumber buildingId floorId tourRooms.id')
      .lean();
    if (unit) {
      const [building, floor] = await Promise.all([
        DevelopmentBuilding.findById(unit.buildingId).select('name').lean(),
        unit.floorId ? DevelopmentFloor.findById(unit.floorId).select('label').lean() : null,
      ]);
      residence.unit = { id: encodeId(String(unit._id)), unitNumber: unit.unitNumber, buildingName: building?.name, floorLabel: floor?.label, ...(unit.tourRooms?.length ? { hasTourRooms: true } : {}) };
    }
  }
  return residence;
};
