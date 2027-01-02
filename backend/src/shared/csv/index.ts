/**
 * One CSV cell. Text that a spreadsheet would treat as a formula (leading
 * = + - @, or a tab/CR that some apps strip first) is neutralised with a
 * leading apostrophe; then RFC 4180 quoting applies.
 */
export const csvCell = (value: unknown): string => {
  if (value === undefined || value === null) return '';
  if (typeof value === 'number') return Number.isFinite(value) ? String(value) : '';
  let s = String(value);
  // Neutralise a formula at the start, after leading whitespace, or after a
  // ; or , that a locale's list separator would turn into a new cell.
  if (/^\s*[=+\-@]|^[\t\r]|[;,]\s*[=+\-@\t\r]/.test(s)) s = `'${s}`;
  // Always quote text so separators inside it never split the cell.
  return `"${s.replace(/"/g, '""')}"`;
};

export const csvRow = (cells: readonly unknown[]): string => cells.map(csvCell).join(',');
