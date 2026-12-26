/**
 * Page numbers for the pager, windowed around the current page so a long list
 * doesn't print forty buttons. `null` marks a gap the caller renders as an
 * ellipsis. The first and last pages are always offered.
 */
export const pageWindow = (current: number, total: number): (number | null)[] => {
    if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);

    const around = [current - 1, current, current + 1].filter(n => n > 1 && n < total);
    const pages = [1, ...around, total];

    return pages.reduce<(number | null)[]>((acc, page, i) => {
        if (i > 0 && page - (pages[i - 1] as number) > 1) acc.push(null);
        acc.push(page);
        return acc;
    }, []);
};
