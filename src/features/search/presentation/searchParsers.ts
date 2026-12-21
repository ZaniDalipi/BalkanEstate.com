/** The buy page's query parameters for nuqs, checked by the rules in `domain/searchCriteria`. */
import { createParser, parseAsString } from 'nuqs';
import { readFilter, readText, URL_KEYS, writeFilter, type UrlKey } from '../domain/searchCriteria';

const parserFor = (key: UrlKey) =>
    createParser({
        parse: (raw) => readFilter(key, raw),
        serialize: (value) => writeFilter(key, value) ?? '',
        eq: (a, b) => writeFilter(key, a) === writeFilter(key, b),
    });

export const searchParsers = {
    ...(Object.fromEntries(URL_KEYS.map((key) => [key, parserFor(key)])) as Record<UrlKey, ReturnType<typeof parserFor>>),
    q: createParser({ parse: (raw) => readText(raw) ?? null, serialize: (value) => value.trim() }),
    /** Older spelling of `q`: read, never written. */
    city: parseAsString,
};
