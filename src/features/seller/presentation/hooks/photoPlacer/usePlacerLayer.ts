import { useEffect, useRef, type RefObject } from 'react';
import { useLatestRef } from '@/src/shared/hooks/useLatestRef';

const FOCUSABLE = 'button:not(:disabled), [href], input, [tabindex]:not([tabindex="-1"])';

/**
 * Makes the placer the top layer: it locks page scroll (restoring whatever
 * lock was there, since it can open over a dialog that keeps the page locked),
 * Esc closes only it, and Tab stays in it. Keys are caught in the window's
 * capture phase so a dialog underneath (which listens on the document) neither
 * closes nor pulls focus back.
 */
export function usePlacerLayer(onClose: () => void): RefObject<HTMLDivElement> {
    const rootRef = useRef<HTMLDivElement>(null);
    const onCloseRef = useLatestRef(onClose);

    useEffect(() => {
        const previous = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => { document.body.style.overflow = previous; };
    }, []);

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                e.stopPropagation();
                e.preventDefault();
                onCloseRef.current();
            } else if (e.key === 'Tab' && rootRef.current) {
                e.stopPropagation();
                const focusable = Array.from(rootRef.current.querySelectorAll<HTMLElement>(FOCUSABLE));
                if (focusable.length === 0) return;
                const first = focusable[0];
                const last = focusable[focusable.length - 1];
                const inside = rootRef.current.contains(document.activeElement);
                if (!inside || (e.shiftKey && document.activeElement === first)) {
                    e.preventDefault();
                    (e.shiftKey ? last : first).focus();
                } else if (!e.shiftKey && document.activeElement === last) {
                    e.preventDefault();
                    first.focus();
                }
            }
        };
        window.addEventListener('keydown', onKey, true);
        // Start keyboard users inside the placer (its close button).
        rootRef.current?.querySelector<HTMLElement>('button')?.focus();
        return () => window.removeEventListener('keydown', onKey, true);
    }, [onCloseRef]);

    return rootRef;
}
