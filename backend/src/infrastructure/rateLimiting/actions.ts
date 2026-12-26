import type { Request } from 'express';

/**
 * How often one change may be repeated:
 * - `person`: something people do now and then (sign up, send, save, delete);
 * - `quick`: something people do in a row (hearts, chat, sorting photos, reviewing imports, admin lists);
 * - `background`: sent by the page itself and limited on its own route, or sent by a payment provider.
 */
export type Pace = 'person' | 'quick' | 'background';

/** Below /api. The first match counts; everything not listed is `person`, so a new route is covered from its first day. */
const PACES: readonly [RegExp, Pace][] = [
  [/^\/(webhooks\/|payments\/paysera\/webhook)/, 'background'],
  [/^\/(analytics\/track|auth\/refresh-token)$/, 'background'],
  [/^\/(view-stats|promo-slots|ad-banners)\//, 'background'],
  [/^\/articles\/[^/]+\/view$/, 'background'],
  [/^\/(admin|listing-sources\/review|notifications)(\/|$)/, 'quick'],
  // Inside a chat or a project; starting one is not
  [/^\/(conversations|dashboard\/developments)\/[^/]+\/./, 'quick'],
  [/\/(toggle|follow|access|upload-images?|signed-urls)$/, 'quick'],
  // Counts wrong passwords by itself; an office signs in from one address
  [/^\/auth\/login$/, 'quick'],
];

const READS = new Set(['GET', 'HEAD', 'OPTIONS']);

const tidy = (path: string): string => path.toLowerCase().replace(/\/+/g, '/').replace(/(.)\/$/, '$1');

/** The pace of a request, or null when it changes nothing. */
export const paceOf = ({ method, path }: Pick<Request, 'method' | 'path'>): Pace | null =>
  READS.has(method) ? null : PACES.find(([pattern]) => pattern.test(tidy(path)))?.[1] ?? 'person';

/** Words of an address stay, everything that names one thing (an id, a number, a code) becomes `:id`. */
const WORD = /^[a-z]+(-[a-z]+)*$/;

/** "Delete a listing" is one action, whichever listing it is. */
export const actionOf = ({ method, path }: Pick<Request, 'method' | 'path'>): string =>
  `${method} ${tidy(path).split('/').slice(0, 8).map((part) => (part === '' || (WORD.test(part) && part.length <= 40) ? part : ':id')).join('/')}`;
