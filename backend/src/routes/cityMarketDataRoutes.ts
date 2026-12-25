import express from 'express';
import { requireConfirmedChange } from '../modules/identity';
import { requirePermission } from '../shared/authorization';
import {
  getFeaturedCitiesController,
  getCitiesByCountryController,
  getCityMarketDataController,
  triggerMarketDataUpdateController,
  refreshCityImagesController,
  getCityImagesController,
  getCityHistoryController,
  getEconomicIndicatorsController,
  getCityGeoDataController,
  seedCityImagesController,
  previewCityMarketDigestController,
  runCityMarketDigestController,
} from '../controllers/cityMarketDataController';
import {
  getSuburbDataController,
  refreshSuburbDataController,
  getNeighbourhoodFactsController,
} from '../controllers/suburbDataController';
import { protect } from '../middleware/auth';

const router = express.Router();

// Public routes
router.get('/featured', getFeaturedCitiesController);
router.get('/country/:country', getCitiesByCountryController);
router.get('/market-data/:city/:country', getCityMarketDataController);
router.get('/suburbs/:city/:country', getSuburbDataController);
router.get('/neighbourhood-facts/:city/:country', getNeighbourhoodFactsController);
router.get('/images/:city/:country', getCityImagesController);
router.get('/history/:city/:country', getCityHistoryController);
router.get('/economic/:country', getEconomicIndicatorsController);
router.get('/geodata/:city/:country', getCityGeoDataController);

// Admin routes
router.get('/market-digest/preview', protect, requirePermission('market.read'), previewCityMarketDigestController);
router.post('/market-digest/run', protect, requirePermission('market.manage'), requireConfirmedChange, runCityMarketDigestController);
router.post('/update-market-data', protect, requirePermission('market.manage'), requireConfirmedChange, triggerMarketDataUpdateController);
router.post('/refresh-images', protect, requirePermission('market.manage'), requireConfirmedChange, refreshCityImagesController);
router.post('/seed-images', protect, requirePermission('market.manage'), requireConfirmedChange, seedCityImagesController);
router.post('/suburbs/:city/:country/refresh', protect, requirePermission('market.manage'), requireConfirmedChange, refreshSuburbDataController);

export default router;
