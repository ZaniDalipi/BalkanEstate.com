import { useEffect, useRef } from 'react';

/**
 * A ref that always holds the latest value, for handlers bound once (on a map
 * built at mount, a socket subscription) that must still call this render's
 * callbacks.
 */
export const useLatestRef = <T,>(value: T) => {
    const ref = useRef(value);
    useEffect(() => { ref.current = value; }, [value]);
    return ref;
};
