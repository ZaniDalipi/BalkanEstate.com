import { useCallback, useState } from 'react';

/** Ids of rows with a request in flight (deleting, toggling, clearing…). */
export const useBusyIds = () => {
  const [ids, setIds] = useState<Set<string>>(new Set());
  const start = useCallback((id: string) => setIds((prev) => new Set(prev).add(id)), []);
  const finish = useCallback((id: string) => setIds((prev) => { const n = new Set(prev); n.delete(id); return n; }), []);
  return { ids, start, finish };
};
