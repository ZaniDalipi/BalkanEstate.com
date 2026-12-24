import { Request, Response } from 'express';
import { invalidateCache } from '../../../infrastructure/cache/responseCache';
import { getObjectIdParam } from '../../../shared/utils/validateParams';
import { adminLogger } from '../../../infrastructure/logging/logger';
import { parseCityShowcaseBody } from '../domain/cityShowcaseInput';
import { uploadMedia } from '../../media';
import { importCitiesFromMarketData } from '../application/cityShowcaseImportService';
import CityShowcase from '../infrastructure/models/CityShowcase';

// GET /api/admin/city-showcase — every panel, active or not
export const listCityShowcaseAdmin = async (_req: Request, res: Response): Promise<void> => {
  try {
    const cities = await CityShowcase.find({}).sort({ displayOrder: 1, city: 1 }).lean();
    res.json({ cities, count: cities.length });
  } catch (err) {
    adminLogger.error('List city showcase error:', err);
    res.status(500).json({ message: 'Failed to load city showcase' });
  }
};

// POST /api/admin/city-showcase
export const createCityShowcase = async (req: Request, res: Response): Promise<void> => {
  try {
    const { error, value } = parseCityShowcaseBody(req.body);
    if (error) { res.status(400).json({ message: error }); return; }

    const city = await CityShowcase.create(value!);
    void invalidateCache('/api/city-showcase');
    res.status(201).json({ city });
  } catch (err) {
    adminLogger.error('Create city showcase error:', err);
    res.status(500).json({ message: 'Failed to create city panel' });
  }
};

// PATCH /api/admin/city-showcase/:id
export const updateCityShowcase = async (req: Request, res: Response): Promise<void> => {
  try {
    const id = getObjectIdParam(req, res, 'id');
    if (!id) return;

    const existing = await CityShowcase.findById(id).lean();
    if (!existing) { res.status(404).json({ message: 'City panel not found' }); return; }

    const { error, value } = parseCityShowcaseBody(req.body, existing as Record<string, unknown>);
    if (error) { res.status(400).json({ message: error }); return; }

    const city = await CityShowcase.findByIdAndUpdate(id, value!, { new: true, runValidators: true });
    if (!city) { res.status(404).json({ message: 'City panel not found' }); return; }

    void invalidateCache('/api/city-showcase');
    res.json({ city });
  } catch (err) {
    adminLogger.error('Update city showcase error:', err);
    res.status(500).json({ message: 'Failed to update city panel' });
  }
};

// DELETE /api/admin/city-showcase/:id
export const deleteCityShowcase = async (req: Request, res: Response): Promise<void> => {
  try {
    const id = getObjectIdParam(req, res, 'id');
    if (!id) return;

    const city = await CityShowcase.findByIdAndDelete(id);
    if (!city) { res.status(404).json({ message: 'City panel not found' }); return; }

    void invalidateCache('/api/city-showcase');
    res.json({ message: 'City panel deleted', id: String(city._id) });
  } catch (err) {
    adminLogger.error('Delete city showcase error:', err);
    res.status(500).json({ message: 'Failed to delete city panel' });
  }
};

// POST /api/admin/city-showcase/import-cities
//
// Copies the cities already in `CityMarketData` into the gallery. Idempotent:
// it matches on city + country, so re-running after the market data grows
// brings in only what is missing. Cities with no usable photo are reported
// back rather than imported — see the service for why.
export const importCityShowcase = async (_req: Request, res: Response): Promise<void> => {
  try {
    const result = await importCitiesFromMarketData();

    void invalidateCache('/api/city-showcase');
    res.json({ message: 'Import complete', ...result });
  } catch (err) {
    adminLogger.error('Import city showcase error:', err);
    res.status(500).json({ message: 'Failed to import cities' });
  }
};

// POST /api/admin/city-showcase/upload-image
//
// Returns the stored URL only; the caller attaches it to a panel with POST or
// PATCH. That split is what lets the create form upload a photo before the
// row it belongs to exists — required, since a row without a photo is invalid.
export const uploadCityShowcaseImage = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.file) { res.status(400).json({ message: 'No image file provided' }); return; }

    // Portrait master: the gallery panel is a tall column — roughly 4:5 when
    // expanded on a desktop and far narrower when collapsed — and it is
    // always `object-cover`, so a landscape master would lose its sides. The
    // ceiling covers an expanded panel on a high-DPI screen without storing
    // more than the largest delivery ever asks for.
    const result = await uploadMedia(req.file.buffer, 'city', {}, {
      maxWidth: 1600,
      maxHeight: 2000, // 4:5, so a portrait upload is never squeezed
      preserveQuality: true,
    });

    void invalidateCache('/api/city-showcase');
    res.json({ url: result.url, publicId: result.publicId });
  } catch (err) {
    adminLogger.error('Upload city showcase image error:', err);
    res.status(500).json({ message: 'Failed to upload image' });
  }
};
