/**
 * How often the "expired" dialog was shown, in localStorage per user (so it
 * survives reloads).
 */
const EXPIRED_DIALOG_KEY = 'be_sub_exp_v3_';

export function readExpiredDialogCount(userId: string): number {
  try {
    const raw = localStorage.getItem(EXPIRED_DIALOG_KEY + userId);
    if (!raw) return 0;
    const n = JSON.parse(raw)?.c;
    return typeof n === 'number' && n >= 0 ? n : 0;
  } catch { return 0; }
}

export function writeExpiredDialogCount(userId: string, n: number): void {
  try { localStorage.setItem(EXPIRED_DIALOG_KEY + userId, JSON.stringify({ c: n })); } catch { /* storage unavailable */ }
}

export function clearExpiredDialogCount(userId: string): void {
  try { localStorage.removeItem(EXPIRED_DIALOG_KEY + userId); } catch { /* storage unavailable */ }
}
