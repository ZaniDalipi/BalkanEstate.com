import { urlKeys, writeFilter } from './searchCriteria';
import { initialFilters, type Filters } from '@/src/shared/types/property.types';

export interface FilterChange {
    /** The filters that changed, as one string. */
    keys: string;
    at: number;
}

/** Changes to the same filter closer together than this are one adjustment. */
const SAME_ADJUSTMENT_MS = 1500;

/** Which filters differ between two searches; '' when they are the same search. */
export const changedFilters = (from: Filters, to: Filters, defaults: Filters = initialFilters): string =>
    [
        ...(from.query.trim() === to.query.trim() ? [] : ['query']),
        ...urlKeys(defaults).filter((key) => writeFilter(key, from[key], defaults) !== writeFilter(key, to[key], defaults)),
    ].join();

/**
 * A choice is a step Back can undo. Typing a word or nudging a price is one
 * step however many changes it takes.
 */
export const historyMode = (previous: FilterChange | null, next: FilterChange): 'push' | 'replace' =>
    previous?.keys === next.keys && next.at - previous.at < SAME_ADJUSTMENT_MS ? 'replace' : 'push';
