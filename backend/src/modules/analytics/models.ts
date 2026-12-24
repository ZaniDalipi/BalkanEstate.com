/**
 * analytics: collections other modules still read directly. A tracked exception
 * (see docs/architecture/DATABASE_ARCHITECTURE.md): prefer a function in index.ts.
 */
export { default as Analytics } from './infrastructure/models/Analytics';
export { default as PageView } from './infrastructure/models/PageView';
