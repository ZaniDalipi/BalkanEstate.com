import type { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';
import { isAppError } from '../shared/http';
import { AppError } from '../shared/http/coded';
import { redactText } from '../infrastructure/security/redaction';
import { serverLogger } from '../infrastructure/logging/logger';

const GENERIC = 'Internal server error';

/** Error texts that come from the inside (database, file system, sockets) and are nobody's business outside. */
const INTERNAL_TEXT = /E11000|Mongo|Cast to |validation failed:|ECONN|ENOTFOUND|ETIMEDOUT|ENOENT|EACCES|at .+:\d+:\d+|(?:^|\s)\/(?:home|app|usr|var|tmp)\/|Cannot read propert|is not a function|undefined \(/;

/** What a failed request may say. `internal` fields only leave the server in development. */
export const safeErrorBody = (body: unknown): unknown => {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) return body;
  const { error, stack, details, errors, ...rest } = body as Record<string, unknown>;
  void stack; void details; void errors;
  if (typeof rest.message === 'string' && INTERNAL_TEXT.test(rest.message)) rest.message = GENERIC;
  // Some endpoints put a machine code in `error` ("NOT_CONFIGURED"); a sentence there is an exception text.
  const code = typeof error === 'string' && /^[A-Z][A-Z0-9_]{2,60}$/.test(error) ? { error } : {};
  return { ...(rest.message === undefined ? { message: GENERIC } : {}), ...rest, ...code };
};

const hidesInternals = (): boolean => process.env.NODE_ENV === 'production' || process.env.NODE_ENV === 'staging';

/** Handlers that answer 500 with `error.message` in the body are cleaned here, in one place. */
export const safeErrorResponses = (req: Request, res: Response, next: NextFunction): void => {
  if (!hidesInternals()) return next();
  const send = res.json.bind(res);
  res.json = (body: unknown) =>
    send(res.statusCode >= 500 && body && typeof body === 'object' && !Array.isArray(body)
      ? { ...(safeErrorBody(body) as object), requestId: req.headers['x-request-id'] }
      : body);
  next();
};

interface ErrorAnswer { status: number; code: string; message: string; field?: string }

/** Errors with a known meaning; null for everything unexpected. */
export const describeError = (error: unknown): ErrorAnswer | null => {
  if (error instanceof AppError) return { status: error.statusCode, code: error.code, message: error.message, field: error.field };
  if (error instanceof mongoose.Error.CastError) return { status: 400, code: 'INVALID_FIELD', message: 'Invalid value', field: error.path };
  const type = (error as { type?: unknown } | null)?.type;
  if (type === 'entity.too.large') return { status: 413, code: 'BODY_TOO_LARGE', message: 'The request is too large.' };
  if (type === 'entity.parse.failed') return { status: 400, code: 'INVALID_JSON', message: 'The request body is not valid JSON.' };
  if (type === 'parameters.too.many' || type === 'encoding.unsupported' || type === 'charset.unsupported') {
    return { status: 400, code: 'INVALID_BODY', message: 'The request body could not be read.' };
  }
  if (error instanceof URIError) return { status: 400, code: 'INVALID_URL', message: 'The address could not be read.' };
  return null;
};

/** The last error handler. The reason goes to the log, never to the client (except in development). */
export const errorHandler = (error: unknown, req: Request, res: Response, next: NextFunction): void => {
  if (res.headersSent) return next(error);
  const requestId = req.headers['x-request-id'];
  // A thrown `shared/http` AppError carries the exact body to answer with.
  if (isAppError(error)) {
    res.status(error.status).json(error.body);
    return;
  }
  const known = describeError(error);
  if (known) {
    res.status(known.status).json({ success: false, code: known.code, message: known.message, field: known.field, requestId });
    return;
  }
  serverLogger.error(`❌ Unhandled error (request ${String(requestId)})`, error);
  const raw = (error as { statusCode?: unknown } | null)?.statusCode;
  const status = typeof raw === 'number' && raw >= 400 && raw < 600 ? raw : 500;
  const isDev = process.env.NODE_ENV === 'development';
  const detail = error instanceof Error ? error : new Error(String(error));
  res.status(status).json({
    message: isDev ? redactText(detail.message) || GENERIC : GENERIC,
    requestId,
    ...(isDev && { stack: detail.stack }),
  });
};

/** An unknown address under /api is a JSON 404, not the website's index.html. */
export const apiNotFound = (_req: Request, res: Response): void => {
  res.status(404).json({ message: 'Route not found' });
};
