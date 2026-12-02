/**
 * An expected failure with the HTTP status and JSON body to answer with.
 *
 * Services throw it for outcomes the client should see (not found, invalid
 * input, conflict); `handle()` turns it into the response. Anything else that
 * escapes a handler is treated as an unexpected 500.
 *
 * The body is passed through unchanged so existing response shapes
 * (`{ message }`, `{ message, code }`) stay exactly as they were.
 */
export class AppError extends Error {
  readonly status: number;
  readonly body: Record<string, unknown>;

  constructor(status: number, body: { message: string } & Record<string, unknown>) {
    super(body.message);
    this.name = 'AppError';
    this.status = status;
    this.body = body;
  }

  static badRequest(message: string, extra: Record<string, unknown> = {}): AppError {
    return new AppError(400, { message, ...extra });
  }

  static notFound(message: string): AppError {
    return new AppError(404, { message });
  }

  static conflict(message: string, extra: Record<string, unknown> = {}): AppError {
    return new AppError(409, { message, ...extra });
  }
}

export const isAppError = (err: unknown): err is AppError => err instanceof AppError;
