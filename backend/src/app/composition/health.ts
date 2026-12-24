import type { Request, Response } from 'express';

/** `GET /health` (Docker and infrastructure probes) and `GET /api/health` (CSRF bootstrap). */
export const healthHandler = (_req: Request, res: Response) => {
  res.status(200).json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    // Which build is running, so a deploy can be checked from outside.
    commit: (
      process.env.RENDER_GIT_COMMIT ||
      process.env.RAILWAY_GIT_COMMIT_SHA ||
      process.env.SOURCE_COMMIT ||
      process.env.GIT_COMMIT ||
      'unknown'
    ).slice(0, 7),
  });
};
