import { hasPermission } from '../../../shared/authorization';
import { Request, Response } from 'express';
import { getSuburbData, refreshSuburbData } from '../application/suburbDataService';
import { getNeighbourhoodFacts } from '../../geo';
import { apiLogger } from '../../../infrastructure/logging/logger';
import { getParam } from '../../../shared/utils/validateParams';

/**
 * @desc    Get suburb data for a city (cached, auto-refresh if stale)
 * @route   GET /api/cities/suburbs/:city/:country
 * @access  Public
 */
export const getSuburbDataController = async (req: Request, res: Response): Promise<void> => {
  try {
    const city = decodeURIComponent(getParam(req, 'city'));
    const country = decodeURIComponent(getParam(req, 'country'));

    const data = await getSuburbData(city, country);

    res.json({
      success: true,
      suburbs: data,
      source: data.dataSource,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Error fetching suburb data';
    apiLogger.error('Error fetching suburb data:', error);

    if (message.includes('City not found')) {
      res.status(404).json({ success: false, message });
      return;
    }

    res.status(500).json({ success: false, message });
  }
};

/**
 * @desc    Force-refresh suburb data for a city from Gemini
 * @route   POST /api/cities/suburbs/:city/:country/refresh
 * @access  Private/Admin
 */
export const refreshSuburbDataController = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!hasPermission(req.user?.role, 'market.manage')) {
      res.status(403).json({ success: false, message: 'Admin access required' });
      return;
    }

    const city = decodeURIComponent(getParam(req, 'city'));
    const country = decodeURIComponent(getParam(req, 'country'));

    const data = await refreshSuburbData(city, country);

    res.json({
      success: true,
      suburbs: data,
      source: data.dataSource,
      message: `Suburb data refreshed for ${city}, ${country}`,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Error refreshing suburb data';
    apiLogger.error('Error refreshing suburb data:', error);

    if (message.includes('City not found')) {
      res.status(404).json({ success: false, message });
      return;
    }

    res.status(500).json({ success: false, message });
  }
};

/**
 * @desc    Facts about every neighbourhood of a city (area, population,
 *          amenities from OpenStreetMap; description and photo from the
 *          Wikipedia/Wikidata pages OSM ties to each neighbourhood)
 * @route   GET /api/cities/neighbourhood-facts/:city/:country
 * @access  Public
 */
export const getNeighbourhoodFactsController = async (req: Request, res: Response): Promise<void> => {
  try {
    const city = decodeURIComponent(getParam(req, 'city'));
    const country = decodeURIComponent(getParam(req, 'country'));
    if (!city || !country || city.length > 80 || country.length > 80) {
      res.status(400).json({ success: false, message: 'City and country are required' });
      return;
    }

    const facts = await getNeighbourhoodFacts(city, country);
    res.json({ success: true, facts });
  } catch (error: unknown) {
    apiLogger.error('Error fetching neighbourhood facts:', error);
    res.status(500).json({ success: false, message: 'Error fetching neighbourhood facts' });
  }
};
