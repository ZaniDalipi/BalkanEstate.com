import { useEffect, useState } from 'react';

/** `value` once it has stopped changing for `ms`; the first one counts at once. */
export function useSettled<T>(value: T | null, ms: number): T | null {
    const [settled, setSettled] = useState(value);
    useEffect(() => {
        const timer = window.setTimeout(() => setSettled(value), ms);
        return () => window.clearTimeout(timer);
    }, [value, ms]);
    return settled ?? value;
}
