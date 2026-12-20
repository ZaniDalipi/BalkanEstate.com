/**
 * Anonymous valuations are owned through a one-time access token. It is kept
 * only for this browser tab (sessionStorage), never in the URL or in
 * localStorage, so it cannot leak to another account on a shared device.
 */

const KEY = 'be:valuation-v2-tokens';

function read(): Record<string, string> {
  try {
    const raw = sessionStorage.getItem(KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, string>) : {};
  } catch {
    return {};
  }
}

export function rememberOwnerToken(valuationId: string, token: string): void {
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ ...read(), [valuationId]: token }));
  } catch { /* storage unavailable: the result is still shown this session */ }
}

export const ownerTokenFor = (valuationId: string): string | undefined => read()[valuationId];

export function forgetOwnerToken(valuationId: string): void {
  const { [valuationId]: _gone, ...rest } = read();
  try { sessionStorage.setItem(KEY, JSON.stringify(rest)); } catch { /* ignore */ }
}
