/**
 * Scrolls the listing flow back to the top of the page. The app scrolls inside
 * `main#main-content` (see App.tsx) rather than the window, so resetting the
 * window alone leaves the new step rendered wherever the previous, much taller
 * step had been scrolled to.
 */
export function scrollPageToTop() {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
    document.getElementById('main-content')?.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    document.querySelectorAll<HTMLElement>('[data-scroll-container]').forEach(el => {
        el.scrollTop = 0;
    });
}
