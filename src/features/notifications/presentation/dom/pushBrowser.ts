import { failure } from '../../domain/push';

/** Service worker + Push API present. */
export const pushSupported = (): boolean => 'serviceWorker' in navigator && 'PushManager' in window;

/** The active service worker registration. */
export async function pushRegistration(): Promise<ServiceWorkerRegistration> {
  let registration: ServiceWorkerRegistration;
  try {
    registration = await navigator.serviceWorker.ready;
  } catch (err) {
    throw new Error(failure('Service Worker registration failed', err));
  }
  if (!registration) throw new Error('Service Worker registration not available');
  return registration;
}

/** Ask for permission (needs a user gesture). */
export async function askPermission(): Promise<NotificationPermission> {
  try {
    return await Notification.requestPermission();
  } catch (err) {
    throw new Error('Permission request failed: ' + (err instanceof Error ? err.message : 'Unknown error'));
  }
}

/** A new browser subscription for the server's key. */
export async function createPushSubscription(registration: ServiceWorkerRegistration, applicationServerKey: Uint8Array): Promise<PushSubscription> {
  let subscription: PushSubscription;
  try {
    subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey });
  } catch (err) {
    throw new Error(failure('Push subscription failed', err));
  }
  if (!subscription || !subscription.endpoint) throw new Error('Push subscription created but endpoint is missing');
  return subscription;
}
