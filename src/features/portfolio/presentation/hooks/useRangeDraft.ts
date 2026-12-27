import { useEffect, useRef, useState } from 'react';
import { TYPING_PAUSE_MS } from '@/src/shared/hooks/useSearchBox';
import { isBackwards, readRange, type NumberRange } from '../../domain/numberRange';

interface Draft {
  min: string;
  max: string;
  /** The range in the link when this was typed; once the link moves on, the draft is over. */
  before: string;
  refused: boolean;
}

const written = (value: number | null): string => (value === null ? '' : String(value));

/** Two number boxes over a range held by the link: used after a pause in typing, unless its ends are the wrong way round. */
export function useRangeDraft(range: NumberRange, commit: (range: NumberRange) => void) {
  const [draft, setDraft] = useState<Draft | null>(null);
  const latest = useRef(commit);
  latest.current = commit;
  const before = `${written(range.min)}-${written(range.max)}`;
  if (draft && draft.before !== before) setDraft(null);

  useEffect(() => {
    if (!draft || draft.refused) return undefined;
    const timer = window.setTimeout(() => {
      const read = readRange(draft.min, draft.max);
      if (read.ok === false) setDraft({ ...draft, refused: true });
      else if (`${written(read.value.min)}-${written(read.value.max)}` === draft.before) setDraft(null);
      else latest.current(read.value);
    }, TYPING_PAUSE_MS);
    return () => window.clearTimeout(timer);
  }, [draft]);

  const min = draft?.min ?? written(range.min);
  const max = draft?.max ?? written(range.max);
  return {
    min,
    max,
    /** The largest is below the smallest: what is listed still follows the last range that made sense. */
    backwards: draft ? draft.refused : isBackwards(range),
    type: (next: { min?: string; max?: string }) => setDraft({ min, max, ...next, before, refused: false }),
  };
}
