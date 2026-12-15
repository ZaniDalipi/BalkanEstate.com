/**
 * The payment being made, kept in sessionStorage under "pending_payment" and
 * encrypted with AES-256-GCM. The key lives only in memory (never stored), so the
 * entry cannot be read after a reload or by extensions that scrape storage.
 */
const STORAGE_KEY = 'pending_payment';

export interface PendingPayment {
  sessionId?: string;
  orderId?: string;
  provider?: string;
  planName: string;
  planInterval: string;
  productId: string;
}

let storageKey: CryptoKey | null = null;

async function getStorageKey(): Promise<CryptoKey> {
  if (storageKey) return storageKey;
  storageKey = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  return storageKey;
}

/** Stores the payment encrypted; if encryption fails nothing is stored. */
export async function savePendingPayment(payment: PendingPayment): Promise<void> {
  try {
    const aesKey = await getStorageKey();
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const encoded = new TextEncoder().encode(JSON.stringify(payment));
    const ciphertext = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, aesKey, encoded));
    const combined = new Uint8Array(iv.length + ciphertext.length);
    combined.set(iv);
    combined.set(ciphertext, iv.length);
    sessionStorage.setItem(STORAGE_KEY, btoa(String.fromCharCode(...combined)));
  } catch {
    sessionStorage.removeItem(STORAGE_KEY);
  }
}

/** Forgets the payment once the provider has returned. */
export function clearPendingPayment(): void {
  if (sessionStorage.getItem(STORAGE_KEY)) sessionStorage.removeItem(STORAGE_KEY);
}
