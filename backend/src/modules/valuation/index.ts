// Public surface of the valuation module: routers for server.ts and adminRoutes.ts,
// and the pure engine for scripts.
export { valuationV2Router, sellerRequestRouter, referralRouter, valuationAdminRouter } from './presentation/routes';
export { runValuation } from './domain/valuationEngine';
export { runBacktest } from './application/backtestService';
export { ESTIMATE_FIELDS, type EstimateInput } from './domain/estimateInput';
export { haversineMetres, placeSpellings, resolveCity, resolveCountryCode } from './domain/places';
export { boundingBox } from './infrastructure/evidenceRepository';
