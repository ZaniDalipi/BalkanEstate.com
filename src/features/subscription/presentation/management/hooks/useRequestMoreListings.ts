import { useCallback, useEffect, useState } from 'react';
import { errorStatus, serverMessage } from '@/src/infrastructure/api/apiErrors';
import { requestMoreListings } from '../../../data/subscriptionApi';

const CLOSE_AFTER_MS = 2000;

/** The "request more listings" dialog: an optional message, sent to the team; it closes 2 s after a success. */
export function useRequestMoreListings() {
  const [showRequestMoreModal, setShowRequestMoreModal] = useState(false);
  const [requestMessage, setRequestMessage] = useState('');
  const [sendingRequest, setSendingRequest] = useState(false);
  const [requestSuccess, setRequestSuccess] = useState(false);
  const [requestError, setRequestError] = useState<string | null>(null);

  useEffect(() => {
    if (!requestSuccess) return;
    const timer = setTimeout(() => {
      setShowRequestMoreModal(false);
      setRequestSuccess(false);
    }, CLOSE_AFTER_MS);
    return () => clearTimeout(timer);
  }, [requestSuccess]);

  const handleRequestMoreListings = useCallback(async () => {
    setSendingRequest(true);
    setRequestError(null);
    setRequestSuccess(false);
    try {
      await requestMoreListings(requestMessage);
      setRequestSuccess(true);
      setRequestMessage('');
    } catch (error) {
      setRequestError(errorStatus(error) !== undefined
        ? serverMessage(error) || 'Failed to send request'
        : (error instanceof Error && error.message) || 'An error occurred while sending your request');
    } finally {
      setSendingRequest(false);
    }
  }, [requestMessage]);

  const closeRequestMore = useCallback(() => {
    setShowRequestMoreModal(false);
    setRequestMessage('');
    setRequestError(null);
  }, []);

  return {
    showRequestMoreModal, openRequestMore: () => setShowRequestMoreModal(true), closeRequestMore,
    requestMessage, setRequestMessage, sendingRequest, requestSuccess, requestError, handleRequestMoreListings,
  };
}
