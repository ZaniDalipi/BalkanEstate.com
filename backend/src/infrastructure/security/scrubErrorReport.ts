import type { ErrorEvent } from '@sentry/node';
import { redact, redactText } from './redaction';

const KEPT_HEADERS = ['user-agent', 'content-type', 'x-request-id'];

/**
 * What may leave for the error-tracking service: where it broke and for which
 * account id. Not the body, cookies, query, email address or any secret that
 * stands in an error text.
 */
export const scrubErrorReport = (event: ErrorEvent): ErrorEvent => {
  const { request, user, exception, breadcrumbs } = event;
  return {
    ...event,
    ...(event.message ? { message: redactText(event.message) } : {}),
    ...(request ? {
      request: {
        method: request.method,
        url: request.url?.split('?')[0],
        headers: Object.fromEntries(Object.entries(request.headers ?? {}).filter(([name]) => KEPT_HEADERS.includes(name.toLowerCase()))),
      },
    } : {}),
    ...(user ? { user: { id: user.id } } : {}),
    ...(exception?.values ? {
      exception: { ...exception, values: exception.values.map((v) => ({ ...v, ...(v.value ? { value: redactText(v.value) } : {}) })) },
    } : {}),
    ...(breadcrumbs ? { breadcrumbs: redact(breadcrumbs) as ErrorEvent['breadcrumbs'] } : {}),
    ...(event.extra ? { extra: redact(event.extra) as ErrorEvent['extra'] } : {}),
    ...(event.contexts ? { contexts: redact(event.contexts) as ErrorEvent['contexts'] } : {}),
  };
};
