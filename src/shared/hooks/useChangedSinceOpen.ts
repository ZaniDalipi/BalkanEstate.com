import { useRef } from 'react';
import { sameFormData } from '../utils/formDraftStorage';

/**
 * Whether a form holds something else than when it opened, and what it started with (to put back
 * when the form's state outlives its window). Files count by themselves: pass their name.
 */
export const useChangedSinceOpen = <T>(value: T, open = true): { changed: boolean; start: T } => {
  const start = useRef<{ value: T } | null>(null);
  if (!open) start.current = null;
  else if (!start.current) start.current = { value };
  const first = start.current ? start.current.value : value;
  return { changed: open && !sameFormData(value, first), start: first };
};
