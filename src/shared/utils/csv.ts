/**
 * One CSV cell. Text a spreadsheet would run as a formula (leading = + - @, or
 * a tab/CR) gets a leading apostrophe; then it is quoted, so a comma or a line
 * break inside it never splits the cell.
 */
export const csvCell = (value: unknown): string => {
  if (value === undefined || value === null) return '';
  if (typeof value === 'number') return Number.isFinite(value) ? String(value) : '';
  let s = String(value);
  if (/^\s*[=+\-@]|^[\t\r]|[;,]\s*[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
};

export const csvRow = (cells: readonly unknown[]): string => cells.map(csvCell).join(',');
