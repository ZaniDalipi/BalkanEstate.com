/**
 * Opens the print window with `name` as the suggested file name (browsers take
 * it from the page title). False when the browser has no way to print.
 */
export function printAs(name: string): boolean {
  if (typeof window.print !== 'function') return false;
  const title = document.title;
  const restore = () => { document.title = title; };
  window.addEventListener('afterprint', restore, { once: true });
  document.title = name;
  try {
    window.print();
    return true;
  } catch {
    window.removeEventListener('afterprint', restore);
    restore();
    return false;
  }
}
