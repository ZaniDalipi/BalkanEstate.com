/**
 * Content module (blog articles + real-estate news): public API.
 *
 * Batch 1 boundary: re-exports the existing routers so callers and the
 * contract tests depend on this module before its internals move.
 */
export { default as articleRouter } from '../../routes/articleRoutes';
export { default as newsRouter } from '../../routes/newsRoutes';
