import { useState, useEffect, useCallback, useRef } from 'react';
import {
  UNSUPPORTED, failure, subscriptionBody, vapidKeyBytes,
  type PushNotificationState, type PushPermissionState,
} from '../../domain/push';
import { fetchVapidPublicKey, registerPushSubscription, unregisterPushSubscription } from '../../data/pushApi';
import { askPermission, createPushSubscription, pushRegistration, pushSupported } from '../dom/pushBrowser';

interface UsePushNotificationsReturn extends PushNotificationState {
  subscribe: () => Promise<boolean>;
  unsubscribe: () => Promise<boolean>;
}

const errorMessage = (err: unknown, fallback: string): string =>
  (err instanceof Error && err.message) || fallback;

/**
 * Web Push subscription for this browser: feature detection, the server's
 * VAPID key, the permission request, and keeping the browser and the server
 * in step (a subscription the server rejects is removed again).
 */
export function usePushNotifications(): UsePushNotificationsReturn {
  const [state, setState] = useState<PushNotificationState>({
    isSupported: false,
    permission: 'unsupported',
    isSubscribed: false,
    isLoading: true,
    error: null,
  });
  const vapidKeyRef = useRef<string | null>(null);

  // Support, the server's key (cached for subscribe) and the current subscription.
  useEffect(() => {
    const checkStatus = async () => {
      if (!pushSupported()) return setState(UNSUPPORTED);
      try {
        const key = await fetchVapidPublicKey();
        if (!key) return setState(UNSUPPORTED);
        vapidKeyRef.current = key;
      } catch {
        // Server not configured or unreachable — hide the toggle silently
        return setState(UNSUPPORTED);
      }
      const permission = Notification.permission as PushPermissionState;
      try {
        const registration = await navigator.serviceWorker.ready;
        const subscription = await registration.pushManager.getSubscription();
        setState({ isSupported: true, permission, isSubscribed: !!subscription, isLoading: false, error: null });
      } catch {
        setState({ isSupported: true, permission, isSubscribed: false, isLoading: false, error: null });
      }
    };
    checkStatus();
  }, []);

  const getVapidKey = useCallback(async (): Promise<string> => {
    if (vapidKeyRef.current) return vapidKeyRef.current;
    try {
      const key = await fetchVapidPublicKey();
      if (!key) throw new Error('Push notifications are not configured on the server');
      vapidKeyRef.current = key;
      return key;
    } catch (err) {
      throw new Error(`VAPID Key Error: ${errorMessage(err, 'Failed to fetch VAPID key')}`);
    }
  }, []);

  const subscribe = useCallback(async (): Promise<boolean> => {
    setState(prev => ({ ...prev, isLoading: true, error: null }));
    try {
      if (!pushSupported()) throw new Error('Service Worker or Push API not supported in this browser');
      const permission = await askPermission();
      if (permission !== 'granted') {
        setState(prev => ({
          ...prev,
          permission: permission as PushPermissionState,
          isLoading: false,
          error: permission === 'denied' ? 'Notifications disabled by user' : null,
        }));
        return false;
      }
      const vapidKey = await getVapidKey();
      const registration = await pushRegistration();
      let applicationServerKey: Uint8Array;
      try {
        applicationServerKey = vapidKeyBytes(vapidKey);
      } catch (err) {
        throw new Error(errorMessage(err, 'Failed to process VAPID key'));
      }
      const subscription = await createPushSubscription(registration, applicationServerKey);
      const body = subscriptionBody(subscription.toJSON());
      try {
        await registerPushSubscription(body);
      } catch (err) {
        // The server did not take it: remove the browser's copy too.
        try { await subscription.unsubscribe(); } catch { /* ignore cleanup errors */ }
        throw new Error(failure('Failed to register subscription with server', err));
      }
      setState({ isSupported: true, permission: 'granted', isSubscribed: true, isLoading: false, error: null });
      return true;
    } catch (err) {
      setState(prev => ({ ...prev, isLoading: false, error: errorMessage(err, 'Failed to subscribe to push notifications') }));
      return false;
    }
  }, [getVapidKey]);

  const unsubscribe = useCallback(async (): Promise<boolean> => {
    setState(prev => ({ ...prev, isLoading: true, error: null }));
    try {
      if (!pushSupported()) throw new Error('Service Worker or Push API not supported');
      const registration = await pushRegistration();
      let subscription: PushSubscription | null;
      try {
        subscription = await registration.pushManager.getSubscription();
      } catch (err) {
        throw new Error(failure('Failed to get push subscription', err));
      }
      if (subscription) {
        // The server first, best effort; the browser's copy goes either way.
        try {
          if (subscription.endpoint) await unregisterPushSubscription(subscription.endpoint);
        } catch (err) {
          console.debug('Backend unsubscribe failed (non-fatal):', err instanceof Error ? err.message : 'Unknown error');
        }
        try {
          await subscription.unsubscribe();
        } catch (err) {
          throw new Error(failure('Failed to unsubscribe locally', err));
        }
      }
      setState(prev => ({ ...prev, isSubscribed: false, isLoading: false, error: null }));
      return true;
    } catch (err) {
      setState(prev => ({ ...prev, isLoading: false, error: errorMessage(err, 'Failed to unsubscribe from push notifications') }));
      return false;
    }
  }, []);

  return { ...state, subscribe, unsubscribe };
}

export default usePushNotifications;
