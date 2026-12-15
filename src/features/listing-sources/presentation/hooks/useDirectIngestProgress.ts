import { useEffect, useRef, useState } from 'react';
import { withProcessedItem, type ListingIngestProgressEvent, type ProcessedItem } from '../../domain/ingestProgress';
import { useIngestProgressEvents } from './useIngestProgressEvents';

/**
 * The progress window's own listener for one feed while it is open: catches
 * events even if the context session lookup misses (e.g. ID mismatch or events
 * arriving before first render). Forgotten when the window closes.
 */
export const useDirectIngestProgress = (sourceId: string, isOpen: boolean) => {
  const [event, setEvent] = useState<ListingIngestProgressEvent | null>(null);
  const [items, setItems] = useState<ProcessedItem[]>([]);
  const previous = useRef<ListingIngestProgressEvent | null>(null);

  useIngestProgressEvents((next) => {
    if (next.sourceId !== sourceId) return;
    setEvent(next);
    const prev = previous.current;
    setItems((list) => withProcessedItem(list, prev, next));
    previous.current = next;
  }, isOpen);

  // Reset direct state when the window closes
  useEffect(() => {
    if (!isOpen) {
      setEvent(null);
      setItems([]);
      previous.current = null;
    }
  }, [isOpen]);

  return { event, items };
};
