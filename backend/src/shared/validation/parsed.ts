/** What every reader returns: the clean value, or why it was refused. */
export type Parsed<T> = { ok: true; value: T } | { ok: false; reason: string };
export type Reader<T> = (raw: unknown) => Parsed<T>;

export const good = <T>(value: T): Parsed<T> => ({ ok: true, value });
export const bad = (reason: string): { ok: false; reason: string } => ({ ok: false, reason });
