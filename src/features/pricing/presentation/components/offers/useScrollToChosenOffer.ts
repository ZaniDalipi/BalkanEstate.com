import { useEffect, useRef } from 'react';

/** Scroll the offers into view when the page opens with an offer chosen (e.g. from the home page). */
export function useScrollToChosenOffer(selectedOfferId: string | null, offerCount: number) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!selectedOfferId || offerCount === 0 || !ref.current) return;
    const timer = setTimeout(() => {
      ref.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 300);
    return () => clearTimeout(timer);
  }, [selectedOfferId, offerCount]);
  return ref;
}
