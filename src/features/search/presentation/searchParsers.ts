/** A search page's query parameters for nuqs, checked by the rules in `domain/searchCriteria`. */
import { createParser, parseAsString } from 'nuqs';
import type { Filters } from '@/src/shared/types/property.types';
import { readFilter, readText, urlKeys, writeFilter, type UrlKey } from '../domain/searchCriteria';

const parserFor = (key: UrlKey, defaults: Filters) =>
    createParser({
        parse: (raw) => readFilter(key, raw),
        serialize: (value) => writeFilter(key, value, defaults) ?? '',
        eq: (a, b) => writeFilter(key, a, defaults) === writeFilter(key, b, defaults),
    });

/** `defaults` is what a link that says nothing means; filters at it are left out. */
export const searchParsersFor = (defaults: Filters) => ({
    ...(Object.fromEntries(urlKeys(defaults).map((key) => [key, parserFor(key, defaults)])) as Record<UrlKey, ReturnType<typeof parserFor>>),
    q: createParser({ parse: (raw) => readText(raw) ?? null, serialize: (value) => value.trim() }),
    // Older spellings of `q`: read, never written.
    city: parseAsString,
    destination: parseAsString,
});
