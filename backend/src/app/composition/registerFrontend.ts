import { existsSync } from 'fs';
import path from 'path';
import express, { type Application, type NextFunction, type Request, type Response } from 'express';
import {
  agencyPageOgMiddleware,
  agentPageOgMiddleware,
  blogArticleOgMiddleware,
  propertyPageOgMiddleware,
} from '../../controllers/ogController';

/** The built frontend, with link previews for social crawlers, or a JSON 404 without a build. */
export const registerFrontend = (app: Application): void => {
  // FRONTEND_DIST_PATH env var can override (set by Docker build).
  // Default: project root dist/, four levels up from backend/dist/app/composition/
  const frontendDist = process.env.FRONTEND_DIST_PATH || path.join(__dirname, '..', '..', '..', '..', 'dist');
  const frontendDistExists = existsSync(frontendDist);

  if (frontendDistExists) {
    // Serve property-specific OG HTML to social media crawlers BEFORE static files.
    // Detects bot user-agents; regular browsers pass through to the SPA catch-all.
    app.get('/property/:slug', propertyPageOgMiddleware);
    app.get('/:lang/property/:slug', propertyPageOgMiddleware);
    app.get('/blog/:slug', blogArticleOgMiddleware);
    app.get('/:lang/blog/:slug', blogArticleOgMiddleware);

    // Agent / agency profiles: the og:image is their profile picture, so a
    // shared link shows the person or the agency's logo rather than the
    // generic site image. Agency slugs are "{country}/{name}", hence two routes.
    app.get('/agents/:slug', agentPageOgMiddleware);
    app.get('/:lang/agents/:slug', agentPageOgMiddleware);
    app.get('/agencies/:country/:name', agencyPageOgMiddleware);
    app.get('/agencies/:slug', agencyPageOgMiddleware);
    app.get('/:lang/agencies/:country/:name', agencyPageOgMiddleware);
    app.get('/:lang/agencies/:slug', agencyPageOgMiddleware);

    // Serve built frontend static assets (JS, CSS, images, icons, etc.)
    // Hashed assets (/assets/*) get a 1-year immutable cache; everything else
    // (including index.html) gets no-cache so browsers always re-validate.
    app.use(express.static(frontendDist, {
      index: false,
      setHeaders: (res, filePath) => {
        if (filePath.includes(`${path.sep}assets${path.sep}`)) {
          res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        } else {
          res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
        }
      },
    }));

    // If a request looks like a static asset but wasn't served above, the file
    // doesn't exist (e.g. a stale browser cache referencing old hashed filenames
    // after a new deploy). Return 404 so the browser doesn't receive index.html
    // with Content-Type: text/html and produce a MIME-type module-script error.
    app.use((req: Request, res: Response, next: NextFunction) => {
      if (/\.(js|mjs|css|woff2?|ttf|eot|ico|png|jpe?g|gif|svg|webp|avif|map)$/i.test(req.path)) {
        res.status(404).end();
        return;
      }
      next();
    });

    // SPA catch-all: serve index.html for any non-API route so that client-side
    // routing (React Router / custom routing in App.tsx) works on direct URL access.
    // Note: path-to-regexp v8+ (used by Express 5) does not accept bare '*' —
    // use '/{*path}' (Express 5) or a regex fallback instead.
    app.use((_req: Request, res: Response) => {
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.sendFile(path.join(frontendDist, 'index.html'));
    });
  } else {
    // Frontend not built yet (development mode) — normal 404 for unknown routes
    app.use((_req: Request, res: Response) => {
      res.status(404).json({ message: 'Route not found' });
    });
  }
};
