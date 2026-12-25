import express, { type Application, type RequestHandler } from 'express';

/** Enough for a listing with its texts in ten languages. */
const USUAL_LIMIT = '1mb';
/** Articles, imported units and pasted feed samples. All of these need a signed-in account. */
const LARGE_LIMIT = '10mb';
const LARGE_PATHS = ['/api/admin', '/api/listing-sources', '/api/dashboard/developments'];

const isLarge = (path: string): boolean => LARGE_PATHS.some((prefix) => path === prefix || path.startsWith(`${prefix}/`));

const bySize = (usual: RequestHandler, large: RequestHandler): RequestHandler => (req, res, next) =>
  (isLarge(req.path) ? large : usual)(req, res, next);

/** Reads JSON and form bodies up to a size that fits the address. Files are read by `modules/uploads`. */
export const applyBodyParsers = (app: Application): void => {
  app.use(bySize(express.json({ limit: USUAL_LIMIT }), express.json({ limit: LARGE_LIMIT })));
  app.use(express.urlencoded({ extended: true, limit: USUAL_LIMIT }));
};
