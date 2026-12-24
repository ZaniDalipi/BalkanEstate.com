/** residences: what the composition root wires up (routers, scheduled jobs, start-up tasks). */
export { backfillPublishedResidences } from './application/billing/residenceBillingJob';
export { migrateResidenceProducts } from './application/billing/residenceProductMigration';
export { residenceJobs } from './application/residenceJobs';
export {
  createResidenceCodesAdmin,
  deleteResidenceCodeAdmin,
  listResidenceCodesAdmin,
  updateResidenceCodeAdmin,
} from './presentation/adminResidenceCodeController';
export {
  addAgencyExtraAdmin,
  getAgencyAllowanceAdmin,
  grantResidenceAdmin,
  listResidencesAdmin,
  setBuildingLimitAdmin,
} from './presentation/adminResidenceController';
export { default as developmentDashboardRoutes } from './presentation/developmentDashboardRoutes';
export { default as developmentRoutes } from './presentation/developmentRoutes';
