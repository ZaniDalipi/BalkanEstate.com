import { Request, Response } from 'express';
import { invalidateCache } from '../../../infrastructure/cache/responseCache';
import { getObjectIdParam } from '../../../shared/utils/validateParams';
import { adminLogger } from '../../../infrastructure/logging/logger';
import { parseDestinationBody } from '../domain/villaDestinationInput';
import { uploadMedia } from '../../media';
import { DEFAULT_VILLA_DESTINATIONS } from '../domain/defaultVillaDestinations';
import VillaDestination from '../infrastructure/models/VillaDestination';

// GET /api/admin/villa-destinations — every destination, active or not
export const listVillaDestinationsAdmin = async (_req: Request, res: Response): Promise<void> => {
  try {
    const destinations = await VillaDestination.find({}).sort({ displayOrder: 1, name: 1 }).lean();
    res.json({ destinations, count: destinations.length });
  } catch (err) {
    adminLogger.error('List villa destinations error:', err);
    res.status(500).json({ message: 'Failed to load villa destinations' });
  }
};

// POST /api/admin/villa-destinations
export const createVillaDestination = async (req: Request, res: Response): Promise<void> => {
  try {
    const { error, value } = parseDestinationBody(req.body);
    if (error) { res.status(400).json({ message: error }); return; }

    const destination = await VillaDestination.create(value!);
    void invalidateCache('/api/villa-destinations');
    res.status(201).json({ destination });
  } catch (err) {
    adminLogger.error('Create villa destination error:', err);
    res.status(500).json({ message: 'Failed to create villa destination' });
  }
};

// PATCH /api/admin/villa-destinations/:id
export const updateVillaDestination = async (req: Request, res: Response): Promise<void> => {
  try {
    const id = getObjectIdParam(req, res, 'id');
    if (!id) return;

    const existing = await VillaDestination.findById(id).lean();
    if (!existing) { res.status(404).json({ message: 'Villa destination not found' }); return; }

    const { error, value } = parseDestinationBody(req.body, existing as Record<string, unknown>);
    if (error) { res.status(400).json({ message: error }); return; }

    const destination = await VillaDestination.findByIdAndUpdate(id, value!, { new: true, runValidators: true });
    if (!destination) { res.status(404).json({ message: 'Villa destination not found' }); return; }

    void invalidateCache('/api/villa-destinations');
    res.json({ destination });
  } catch (err) {
    adminLogger.error('Update villa destination error:', err);
    res.status(500).json({ message: 'Failed to update villa destination' });
  }
};

// DELETE /api/admin/villa-destinations/:id
export const deleteVillaDestination = async (req: Request, res: Response): Promise<void> => {
  try {
    const id = getObjectIdParam(req, res, 'id');
    if (!id) return;

    const destination = await VillaDestination.findByIdAndDelete(id);
    if (!destination) { res.status(404).json({ message: 'Villa destination not found' }); return; }

    void invalidateCache('/api/villa-destinations');
    res.json({ message: 'Villa destination deleted', id: String(destination._id) });
  } catch (err) {
    adminLogger.error('Delete villa destination error:', err);
    res.status(500).json({ message: 'Failed to delete villa destination' });
  }
};

// POST /api/admin/villa-destinations/import-defaults
// Brings the built-in destinations into the database so they can be curated.
// Idempotent: matches on `query`, the field that drives the villa search, so
// re-running never duplicates a destination an admin has since renamed.
export const importDefaultVillaDestinations = async (_req: Request, res: Response): Promise<void> => {
  try {
    const existing = await VillaDestination.find({}, 'query').lean();
    const taken = new Set(existing.map(d => String(d.query)));

    const toInsert = DEFAULT_VILLA_DESTINATIONS
      .map((d, index) => ({ ...d, displayOrder: index, isActive: true }))
      .filter(d => !taken.has(d.query));

    if (toInsert.length > 0) await VillaDestination.insertMany(toInsert);
    void invalidateCache('/api/villa-destinations');

    res.json({
      message: 'Import complete',
      imported: toInsert.length,
      skipped: DEFAULT_VILLA_DESTINATIONS.length - toInsert.length,
    });
  } catch (err) {
    adminLogger.error('Import villa destinations error:', err);
    res.status(500).json({ message: 'Failed to import destinations' });
  }
};

// POST /api/admin/villa-destinations/upload-image
export const uploadVillaDestinationImage = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.file) { res.status(400).json({ message: 'No image file provided' }); return; }

    // Portrait: the corridor card is 18:25 and a card fills a large part of
    // the frame as it exits, so a small upload would visibly soften there.
    //
    // 1200px was the ceiling on everything downstream. Measured on the real
    // corridor, a mid-corridor card on a 390px phone at 3x already needs
    // about 1080 device pixels across and the larger ones need several
    // thousand, so the stored master was being upscaled before it ever
    // reached the screen. 2200 matches what the frontend will now ask for at
    // most, and `preserveQuality` stops the master being re-compressed on
    // the way in — it is compressed again on every delivery anyway.
    const result = await uploadMedia(req.file.buffer, 'destination', {}, {
      maxWidth: 2200,
      maxHeight: 3056, // 2200 / (18/25), so a portrait upload is never squeezed
      preserveQuality: true,
    });

    void invalidateCache('/api/villa-destinations');
    res.json({ url: result.url, publicId: result.publicId });
  } catch (err) {
    adminLogger.error('Upload villa destination image error:', err);
    res.status(500).json({ message: 'Failed to upload image' });
  }
};
