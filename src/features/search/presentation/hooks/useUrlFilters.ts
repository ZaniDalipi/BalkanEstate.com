import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { initialFilters, type Filters } from '@/types';
import { readText, searchFromFilters } from '../../domain/searchCriteria';
import { changedFilters, historyMode, type FilterChange } from '../../domain/searchHistory';
import { boxText, settleDraft, type TextDraft } from '../../domain/textDraft';
import { useSearchCriteria } from './useSearchCriteria';

/** Typing settles for this long before it becomes a search. */
const TYPING_MS = 300;

const committedText = (text: string) => readText(text) ?? '';

/**
 * A search page's filters. The URL holds the search; the only thing kept beside
 * it is the text in the box while it differs (being typed, or only shown).
 *
 * `onReplaced` is told when a search arrives from outside the page's own
 * controls (Back, a link), so what belonged to the old one can be dropped.
 */
export function useUrlFilters(onReplaced: () => void, defaults: Filters = initialFilters) {
    const [criteria, setCriteria] = useSearchCriteria(defaults);
    const [draft, setDraft] = useState<TextDraft | null>(null);
    const filters = useMemo<Filters>(
        () => ({ ...criteria, query: boxText(draft, criteria.query) }),
        [criteria, draft],
    );

    const latest = useRef({ criteria, filters, onReplaced });
    latest.current = { criteria, filters, onReplaced };
    const typing = useRef<number | undefined>(undefined);
    const lastChange = useRef<FilterChange | null>(null);
    const expectedUrl = useRef(searchFromFilters(criteria, '', defaults));

    const commit = useCallback((next: Filters, history?: 'push' | 'replace') => {
        window.clearTimeout(typing.current);
        const keys = changedFilters(latest.current.criteria, next, defaults);
        if (!keys) return;
        const change = { keys, at: Date.now() };
        expectedUrl.current = searchFromFilters({ ...next, query: committedText(next.query) }, '', defaults);
        setCriteria(next, { history: history ?? historyMode(lastChange.current, change) });
        lastChange.current = change;
    }, [setCriteria, defaults]);

    /** Search with `next`; `shownText` is what the box says when that is not its query. */
    const applyFilters = useCallback((next: Filters, shownText = next.query) => {
        setDraft({ text: shownText, before: latest.current.criteria.query, after: committedText(next.query) });
        commit(next);
    }, [commit]);

    const typeText = useCallback((text: string) => {
        window.clearTimeout(typing.current);
        setDraft({ text, before: latest.current.criteria.query, after: committedText(text) });
        typing.current = window.setTimeout(() => commit({ ...latest.current.criteria, query: text }), TYPING_MS);
    }, [commit]);

    /** Shows a place's name without searching for the words. */
    const showText = useCallback((text: string) => {
        const { query } = latest.current.criteria;
        setDraft({ text, before: query, after: query });
    }, []);

    const url = searchFromFilters(criteria, '', defaults);
    useEffect(() => {
        if (url === expectedUrl.current) return;
        expectedUrl.current = url;
        lastChange.current = null;
        window.clearTimeout(typing.current);
        latest.current.onReplaced();
    }, [url]);
    useEffect(() => setDraft((current) => settleDraft(current, criteria.query)), [criteria.query]);
    useEffect(() => () => window.clearTimeout(typing.current), []);

    return { criteria, filters, commit, applyFilters, typeText, showText };
}
