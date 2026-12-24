/**
 * The valuation module's error helpers (from main): `AppError(status, code, message, field)`
 * answering `{ success: false, code, message, field }`. The content module uses the
 * `AppError`/`handle` exported from `./index` (status + body); the two shapes stay separate
 * so neither module's responses change.
 */
/**
 * Thin-controller helpers. Services throw `AppError`; `handle` turns it into
 * a JSON response and keeps every other failure a generic 500 with the
 * endpoint's own message, so internals never leak to the client.
 */

import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { apiLogger } from '../../infrastructure/logging/logger';

export class AppError extends Error {
  constructor(public readonly statusCode: number, public readonly code: string, message: string, public readonly field?: string) {
    super(message);
  }
  static badRequest(code: string, message: string, field?: string) { return new AppError(400, code, message, field); }
  static unauthorized(message = 'Authentication required') { return new AppError(401, 'UNAUTHORIZED', message); }
  static forbidden(code = 'FORBIDDEN', message = 'Not allowed') { return new AppError(403, code, message); }
  static notFound(message = 'Not found') { return new AppError(404, 'NOT_FOUND', message); }
  static conflict(code: string, message: string) { return new AppError(409, code, message); }
  static tooMany(message: string) { return new AppError(429, 'RATE_LIMITED', message); }
}

export function handle(fn: (req: Request, res: Response) => Promise<void>, failureMessage: string): RequestHandler {
  return (req: Request, res: Response, _next: NextFunction) => {
    fn(req, res).catch((error: unknown) => {
      if (error instanceof AppError) {
        res.status(error.statusCode).json({ success: false, code: error.code, message: error.message, field: error.field });
        return;
      }
      apiLogger.error(failureMessage, error instanceof Error ? error.message : String(error));
      res.status(500).json({ success: false, message: failureMessage });
    });
  };
}
