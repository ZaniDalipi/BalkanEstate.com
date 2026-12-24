/**
 * promotions: collections other modules still read directly. A tracked exception
 * (see docs/architecture/DATABASE_ARCHITECTURE.md): prefer a function in index.ts.
 */
export { default as Promotion } from './infrastructure/models/Promotion';
export { default as PromotionPlan } from './infrastructure/models/PromotionPlan';
