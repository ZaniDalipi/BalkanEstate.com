import express from 'express';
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
router.get('/market-digest/preview', protect, previewCityMarketDigestController);
router.post('/market-digest/run', protect, runCityMarketDigestController);
router.post('/update-market-data', protect, triggerMarketDataUpdateController);
router.post('/refresh-images', protect, refreshCityImagesController);
router.post('/seed-images', protect, seedCityImagesController);
router.post('/suburbs/:city/:country/refresh', protect, refreshSuburbDataController);

export default router;
