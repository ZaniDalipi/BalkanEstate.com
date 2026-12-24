/** market: what the composition root wires up (routers, scheduled jobs, start-up tasks). */
export { removeDuplicateCities } from './application/cityDuplicateCleanup';
export { ensureAllFeaturedCitiesExist, updateAllCityMarketData } from './application/cityMarketDataService';
export { marketJobs } from './application/marketJobs';
export { startCityMarketDataUpdateJob } from './application/updateCityMarketData';
export { default as cityMarketDataRoutes } from './presentation/cityMarketDataRoutes';
export { default as cityShowcaseRoutes } from './presentation/cityShowcaseRoutes';
export { default as marketPageRoutes, marketPriceRouter } from './presentation/marketPageRoutes';
export { default as villaDestinationRoutes } from './presentation/villaDestinationRoutes';
export { ensureCityDirectoryEntry, listCityDirectory } from './presentation/cityDirectoryController';
export {
  clearCityPhoto,
  listCityPhotos,
  setCityPhoto,
  uploadCityPhoto,
} from './presentation/cityPhotoAdminController';
export {
  createCityShowcase,
  deleteCityShowcase,
  importCityShowcase,
  listCityShowcaseAdmin,
  updateCityShowcase,
  uploadCityShowcaseImage,
} from './presentation/cityShowcaseAdminController';
export {
  createVillaDestination,
  deleteVillaDestination,
  importDefaultVillaDestinations,
  listVillaDestinationsAdmin,
  updateVillaDestination,
  uploadVillaDestinationImage,
} from './presentation/villaDestinationAdminController';
