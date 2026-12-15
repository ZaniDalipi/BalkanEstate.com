import { useEffect, useRef, useState } from 'react';

/**
 * The live height of an element (`ref`), starting from `initial`.
 *
 * The floating mobile header sits above the list rather than in it, so the
 * list needs a spacer of exactly its height. It is measured rather than
 * hard-coded: the height moves with the safe-area inset, the pill's filter
 * badge and the text length in other languages. (A hard-coded 56px once left
 * the market toggle and the sort under the ~142px header, unclickable.)
 */
export function useMeasuredHeight<T extends HTMLElement>(initial: number) {
    const ref = useRef<T>(null);
    const [height, setHeight] = useState(initial);
    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        const measure = () => setHeight(el.getBoundingClientRect().height);
        measure();
        const ro = new ResizeObserver(measure);
        ro.observe(el);
        return () => ro.disconnect();
    });
    return { ref, height };
}
