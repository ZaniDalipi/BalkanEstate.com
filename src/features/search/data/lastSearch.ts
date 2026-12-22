/**
 * The last search on the buy page, as its query string. Only a memory for
 * coming back through a bare `/search` (the sidebar); while the page is open
 * the URL alone says what is being searched. Gone on reload, on purpose.
 */
let lastSearch = '';

export const recallSearch = (): string => lastSearch;

export const rememberSearch = (search: string): void => {
    lastSearch = search;
};
