export type CodeKind = 'app' | 'recovery';

/** What was typed or pasted, as the field shows it: "123 456" → "123456", "k7qm2xhd" → "K7QM-2XHD". */
export const tidyCode = (kind: CodeKind, typed: string): string => {
  if (kind === 'app') return typed.replace(/\D/g, '').slice(0, 6);
  const signs = typed.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
  return signs.replace(/(.{4})(?=.)/g, '$1-');
};

export const isCompleteCode = (kind: CodeKind, code: string): boolean =>
  kind === 'app' ? /^\d{6}$/.test(code) : /^[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(code);

/** "JBSWY3DP…" in groups of four, easier to type from the screen. */
export const groupedKey = (secret: string): string => secret.replace(/(.{4})(?=.)/g, '$1 ');
