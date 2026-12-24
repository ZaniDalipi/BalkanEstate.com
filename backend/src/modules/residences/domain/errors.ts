import { applyErrorMeta, type ErrorDetails, type ErrorMeta } from './errorMeta';

export class ForbiddenError extends Error {
  readonly statusCode = 403;
  code?: string;
  details?: ErrorDetails;
  constructor(message: string, meta?: ErrorMeta) {
    super(message);
    this.name = 'ForbiddenError';
    applyErrorMeta(this, meta);
  }
}

export class ValidationError extends Error {
  readonly statusCode = 400;
  code?: string;
  details?: ErrorDetails;
  constructor(message: string, meta?: ErrorMeta) {
    super(message);
    this.name = 'ValidationError';
    applyErrorMeta(this, meta);
  }
}
