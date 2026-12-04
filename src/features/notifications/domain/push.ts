/** The browser's notification permission, or 'unsupported' without Web Push. */
export type PushPermissionState = 'prompt' | 'granted' | 'denied' | 'unsupported';

export interface PushNotificationState {
  isSupported: boolean;
  permission: PushPermissionState;
  isSubscribed: boolean;
  isLoading: boolean;
  error: string | null;
}

/** No Web Push here (no service worker, no Push API, or no server key): the toggle hides. */
export const UNSUPPORTED: PushNotificationState = {
  isSupported: false, permission: 'unsupported', isSubscribed: false, isLoading: false, error: null,
};

/**
 * A URL-safe base64 VAPID key as the bytes the Push API wants.
 * @throws {Error} If the key format is invalid
 */
export function vapidKeyBytes(base64String: string): Uint8Array {
  if (!base64String || typeof base64String !== 'string') {
    throw new Error('Invalid VAPID key: must be a non-empty string');
  }
  try {
    const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
    const rawData = atob((base64String + padding).replace(/-/g, '+').replace(/_/g, '/'));
    const outputArray = new Uint8Array(rawData.length);
    for (let i = 0; i < rawData.length; i++) outputArray[i] = rawData.charCodeAt(i);
    return outputArray;
  } catch {
    throw new Error('Invalid VAPID key: failed to decode base64');
  }
}

/** What the server stores for one browser subscription. */
export interface PushSubscriptionBody {
  endpoint: string;
  keys: { p256dh: string; auth: string };
}

/**
 * The subscription as the server wants it.
 * @throws {Error} When the browser's subscription lacks the endpoint or keys
 */
export function subscriptionBody(json: { endpoint?: string; keys?: Record<string, string> }): PushSubscriptionBody {
  if (!json.endpoint) throw new Error('Invalid subscription: missing endpoint');
  if (!json.keys?.p256dh || !json.keys?.auth) throw new Error('Invalid subscription: missing encryption keys');
  return { endpoint: json.endpoint, keys: { p256dh: json.keys.p256dh, auth: json.keys.auth } };
}

/** "<what failed>: <why>", or the fallback when the cause has no message. */
export const failure = (what: string, err: unknown): string =>
  `${what}: ${err instanceof Error ? err.message : 'Unknown error'}`;
