import { pickFields } from '../../../shared/validation';
import { Request, Response } from 'express';
import { Property } from '../../properties/models';
import { runSource } from '../application/listingIngestService';
import { previewSource, getPreviewSession, deletePreviewSession } from '../application/listingPreviewService';
import type { RawListing } from '../infrastructure/adapters/types';
import { feedConfigOrRespond } from './feedConfigValidation';
import ListingSource, { type ListingAdapterType } from '../infrastructure/models/ListingSource';

/** GET /api/admin/listing-sources */
export const list = async (_req: Request, res: Response): Promise<void> => {
  const sources = await ListingSource.find().sort({ createdAt: -1 });
  res.json({ sources });
};

/** GET /api/admin/listing-sources/:id */
export const get = async (req: Request, res: Response): Promise<void> => {
  const source = await ListingSource.findById(req.params.id);
  if (!source) {
    res.status(404).json({ message: 'ListingSource not found' });
    return;
  }
  res.json({ source });
};

/** What staff set themselves; run results and counters belong to the importer. */
const SOURCE_FIELDS = ['name', 'slug', 'baseUrl', 'enabled', 'adapterType', 'adapterConfig', 'fieldMap', 'schedule', 'rateLimitRpm', 'userId', 'acceptedTermsAt'] as const;

/** POST /api/admin/listing-sources */
export const create = async (req: Request, res: Response): Promise<void> => {
  const adapterConfig = feedConfigOrRespond(res, req.body?.adapterType, req.body?.adapterConfig);
  if (!adapterConfig) return;
  try {
    const source = await ListingSource.create({ ...pickFields(req.body, SOURCE_FIELDS), adapterConfig });
    res.status(201).json({ source });
  } catch (err) {
    res.status(400).json({ message: (err as Error).message });
  }
};

/** PUT /api/admin/listing-sources/:id */
export const update = async (req: Request, res: Response): Promise<void> => {
  const body = pickFields(req.body, SOURCE_FIELDS);
  if (body.adapterConfig !== undefined || body.adapterType !== undefined) {
    const existing = await ListingSource.findById(req.params.id).select('adapterType adapterConfig').lean();
    if (!existing) {
      res.status(404).json({ message: 'ListingSource not found' });
      return;
    }
    const checked = feedConfigOrRespond(res, (body.adapterType ?? existing.adapterType) as ListingAdapterType, body.adapterConfig ?? existing.adapterConfig);
    if (!checked) return;
    body.adapterConfig = checked;
  }
  const source = await ListingSource.findByIdAndUpdate(req.params.id, body, {
    new: true,
    runValidators: true,
  });
  if (!source) {
    res.status(404).json({ message: 'ListingSource not found' });
    return;
  }
  res.json({ source });
};

/** DELETE /api/admin/listing-sources/:id */
export const remove = async (req: Request, res: Response): Promise<void> => {
  const source = await ListingSource.findByIdAndDelete(req.params.id);
  if (!source) {
    res.status(404).json({ message: 'ListingSource not found' });
    return;
  }
  res.json({ ok: true });
};

/**
 * POST /api/admin/listing-sources/:id/run
 * Trigger an immediate ingest for one source. Useful for testing
 * a new fieldMap/selectors config without waiting for the cron tick.
 */
export const runNow = async (req: Request, res: Response): Promise<void> => {
  const source = await ListingSource.findById(req.params.id);
  if (!source) {
    res.status(404).json({ message: 'ListingSource not found' });
    return;
  }
  const fullRefresh = req.query.fullRefresh === 'true';
  const limit = req.query.limit ? Math.max(1, Math.floor(Number(req.query.limit)) || 1) : undefined;
  const stats = await runSource(source, { fullRefresh, limit });
  res.json({ stats });
};

/**
 * POST /api/admin/listing-sources/:id/preview
 * Fetch listings from the source adapter without saving anything to the DB.
 * Returns a preview token + array of display items so the user can review
 * and select which listings to actually import before committing.
 */
export const preview = async (req: Request, res: Response): Promise<void> => {
  const source = await ListingSource.findById(req.params.id);
  if (!source) {
    res.status(404).json({ message: 'ListingSource not found' });
    return;
  }
  const limit = req.query.limit ? Math.max(1, Math.floor(Number(req.query.limit)) || 1) : undefined;
  try {
    const result = await previewSource(source, { limit });
    res.json(result);
  } catch (err) {
    res.status(500).json({ message: (err as Error).message });
  }
};

/**
 * POST /api/admin/listing-sources/:id/confirm-import
 * Import only the approved listings from a previous preview session.
 * Body: { previewId: string, approvedIds: string[] }
 * Only approved items are saved; only they count toward the monthly limit.
 */
export const confirmImport = async (req: Request, res: Response): Promise<void> => {
  const source = await ListingSource.findById(req.params.id);
  if (!source) {
    res.status(404).json({ message: 'ListingSource not found' });
    return;
  }

  const { previewId, approvedIds } = req.body as { previewId?: string; approvedIds?: string[] };
  if (!previewId || !Array.isArray(approvedIds)) {
    res.status(400).json({ message: 'previewId and approvedIds are required' });
    return;
  }

  const session = getPreviewSession(previewId);
  if (!session) {
    res.status(410).json({ message: 'Preview session expired. Please fetch listings again.' });
    return;
  }

  const approvedSet = new Set(approvedIds);
  const preFetched: RawListing[] = approvedIds
    .filter((id) => approvedSet.has(id) && session.rawMap[id])
    .map((id) => session.rawMap[id]);

  deletePreviewSession(previewId);

  if (preFetched.length === 0) {
    res.json({
      stats: {
        sourceSlug: source.slug,
        fetched: 0,
        imported: 0,
        updated: 0,
        failed: 0,
        deferred: 0,
        errors: [],
        durationMs: 0,
      },
    });
    return;
  }

  const stats = await runSource(source, { preFetched });

  if (stats.imported > 0) {
    stats.incompleteCount = await Property.countDocuments({
      source: source.slug,
      $or: [
        { address: { $in: [null, undefined, ''] } },
        { city: { $in: [null, undefined, ''] } },
        { price: { $in: [null, undefined, 0] } },
      ],
    });
  }

  res.json({ stats });
};

/**
 * GET /api/admin/listing-sources/:id/stats
 * Returns lifetime counters plus the 20 most recently ingested properties.
 */
export const stats = async (req: Request, res: Response): Promise<void> => {
  const source = await ListingSource.findById(req.params.id);
  if (!source) {
    res.status(404).json({ message: 'ListingSource not found' });
    return;
  }
  const recent = await Property.find({ source: source.slug })
    .sort({ sourceFetchedAt: -1 })
    .limit(20)
    .select('_id title city country price sourceListingId sourceUrl sourceFetchedAt');

  res.json({
    source: {
      _id: source._id,
      slug: source.slug,
      enabled: source.enabled,
      adapterType: source.adapterType,
      lastRunAt: source.lastRunAt,
      lastSuccessAt: source.lastSuccessAt,
      lastErrorMessage: source.lastErrorMessage,
      listingsImported: source.listingsImported,
      listingsUpdated: source.listingsUpdated,
      listingsFailed: source.listingsFailed,
    },
    recent,
  });
};
