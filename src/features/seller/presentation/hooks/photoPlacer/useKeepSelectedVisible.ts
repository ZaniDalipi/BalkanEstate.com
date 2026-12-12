import { useEffect, type RefObject } from 'react';

/**
 * Keeps the selected photo visible in its list, scrolling only the list,
 * never the page behind the editor.
 */
export function useKeepSelectedVisible(listRef: RefObject<HTMLDivElement>, selected: number) {
    useEffect(() => {
        const list = listRef.current;
        const el = list?.children[selected] as HTMLElement | undefined;
        if (!list || !el) return;
        if (list.scrollWidth > list.clientWidth) {
            list.scrollTo({ left: el.offsetLeft - (list.clientWidth - el.offsetWidth) / 2, behavior: 'smooth' });
        } else if (el.offsetTop < list.scrollTop || el.offsetTop + el.offsetHeight > list.scrollTop + list.clientHeight) {
            list.scrollTo({ top: el.offsetTop - 8, behavior: 'smooth' });
        }
    }, [listRef, selected]);
}
