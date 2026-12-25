import { limiterFor } from '../infrastructure/rateLimiting';
import express from 'express';
import { getTerrainElevationGrid } from '../controllers/terrainController';

const router = express.Router();

// Public: anyone browsing the map can check how steep a piece of land is.
router.get('/elevation-grid', limiterFor('terrain'), getTerrainElevationGrid);

export default router;
