import { useEffect, useRef, useState } from 'react';

export const TYPING_PAUSE_MS = 400;

interface Draft {
  text: string;
  /** The search in the link when this was typed; once the link moves on, the draft is over. */
  before: string;
}

/**
 * A search box over text held by the link. Typing shows at once and is
 * committed after a pause (or at once with `submit`); Back, or a link, replaces
 * what the box shows. The first search is a step in history, refining it is not.
 */
export function useSearchBox(committed: string, commit: (text: string, history: 'push' | 'replace') => void) {
  const [draft, setDraft] = useState<Draft | null>(null);
  const latest = useRef(commit);
  latest.current = commit;

  // The link caught up with what was typed: from here on it belongs to that search.
  if (draft && draft.before !== committed) {
    setDraft(draft.text.trim() === committed ? { ...draft, before: committed } : null);
  }
  const text = draft?.text ?? committed;
  const wanted = text.trim();

  const send = (next: string) => {
    if (next !== committed) latest.current(next, next && committed ? 'replace' : 'push');
  };
  useEffect(() => {
    if (wanted === committed) return undefined;
    const timer = window.setTimeout(() => latest.current(wanted, wanted && committed ? 'replace' : 'push'), TYPING_PAUSE_MS);
    return () => window.clearTimeout(timer);
  }, [wanted, committed]);

  return {
    text,
    type: (next: string) => setDraft({ text: next, before: committed }),
    /** Searches for `next` (or what is typed) without waiting. */
    submit: (next = text) => {
      setDraft({ text: next, before: committed });
      send(next.trim());
    },
    /** Forgets what was typed but not searched for. */
    drop: () => setDraft(null),
  };
}
