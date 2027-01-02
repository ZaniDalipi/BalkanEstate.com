import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { isPaymentConfirmed, type PaymentStatusAnswer } from '../../../domain/checkout';
import { PAYMENTS_DEV_MODE } from '../../../domain/paymentsLaunch';
import { checkPaymentStatus } from '../../../data/paymentApi';

const POLL_EVERY_MS = 6000; // slow enough to stay under the rate limit
const MAX_CHECKS = 30;
const DEV_NOTE_MS = 10000;

interface Callbacks {
  /** The payment went through. */
  onConfirmed: (sessionId: string, answer: PaymentStatusAnswer) => void;
  /** No confirmation after the last check, and the provider's window is closed. */
  onTimedOut: () => void;
  /** The provider says the payment did not go through. */
  onFailed: () => void;
}

/**
 * Waits for the provider to confirm a payment made in its popup, checking every 6 s
 * (at most 30 times). On a development host it only shows a note for 10 s.
 */
export function usePaymentPolling(callbacks: Callbacks) {
  const { t } = useTranslation(['payment', 'common']);
  const [isPolling, setIsPolling] = useState(false);
  const [pollingMessage, setPollingMessage] = useState('');
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const watchRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const popupRef = useRef<Window | null>(null);
  const latest = useRef({ callbacks, t, isPolling });
  latest.current = { callbacks, t, isPolling };

  const stop = () => {
    if (pollRef.current) clearInterval(pollRef.current);
    pollRef.current = null;
    setIsPolling(false);
    setPollingMessage('');
  };

  useEffect(() => () => {
    if (pollRef.current) clearInterval(pollRef.current);
    if (watchRef.current) clearInterval(watchRef.current);
  }, []);

  /** Notices when the provider's window is closed while the payment is still being checked. */
  const watchPopup = (popup: Window) => {
    if (watchRef.current) clearInterval(watchRef.current);
    watchRef.current = setInterval(() => {
      if (!popup.closed) return;
      if (watchRef.current) clearInterval(watchRef.current);
      watchRef.current = null;
      if (latest.current.isPolling) setPollingMessage(latest.current.t('payment:polling.verifyingAfterClose'));
    }, 1000);
  };

  const start = (sessionId: string, provider: string, popup: Window) => {
    popupRef.current = popup;
    watchPopup(popup);
    if (PAYMENTS_DEV_MODE) {
      setIsPolling(true);
      setPollingMessage(t('payment:polling.devMode'));
      setTimeout(() => {
        setIsPolling(false);
        setPollingMessage('');
      }, DEV_NOTE_MS);
      return;
    }

    let attempts = 0;
    setIsPolling(true);
    setPollingMessage(t('payment:polling.waitingForPayment'));
    pollRef.current = setInterval(async () => {
      attempts++;
      const tr = latest.current.t;
      if (popupRef.current?.closed) setPollingMessage(tr('payment:polling.windowClosed'));
      try {
        const answer = await checkPaymentStatus(sessionId, provider);
        if (isPaymentConfirmed(answer)) {
          if (pollRef.current) clearInterval(pollRef.current);
          pollRef.current = null;
          setIsPolling(false);
          latest.current.callbacks.onConfirmed(sessionId, answer);
          return;
        }
        if (answer.paymentStatus === 'failed') {
          stop();
          latest.current.callbacks.onFailed();
          return;
        }
        if (answer.paymentStatus === 'processing') setPollingMessage(tr('payment:polling.processing'));
        else if (attempts > 10 && popupRef.current?.closed) setPollingMessage(tr('payment:polling.verifying'));
      } catch {
        // Not answered this time: keep checking.
      }
      if (attempts >= MAX_CHECKS) {
        stop();
        if (popupRef.current?.closed) latest.current.callbacks.onTimedOut();
      }
    }, POLL_EVERY_MS);
  };

  /** Stops checking and closes the provider's window if it is still open. */
  const cancel = () => {
    stop();
    if (popupRef.current && !popupRef.current.closed) popupRef.current.close();
  };

  return { isPolling, pollingMessage, start, stop, cancel };
}
