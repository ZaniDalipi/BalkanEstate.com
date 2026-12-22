/**
 * Text in the search box that differs from the search in the URL: being typed,
 * or a place name shown without searching for it. It holds only while the URL
 * says what it said when the text was written, so Back or a link replaces it.
 */
export interface TextDraft {
    text: string;
    /** The search text in the URL when this was written. */
    before: string;
    /** The search text the URL is about to have. */
    after: string;
}

/** What the box shows. */
export const boxText = (draft: TextDraft | null, committed: string): string =>
    draft && (committed === draft.before || committed === draft.after) ? draft.text : committed;

/** The draft once the URL reads `committed`: it no longer survives a step back. */
export const settleDraft = (draft: TextDraft | null, committed: string): TextDraft | null => {
    if (!draft || draft.before === draft.after) return draft && committed === draft.after ? draft : null;
    if (committed === draft.after) return { ...draft, before: draft.after };
    return committed === draft.before ? draft : null;
};
