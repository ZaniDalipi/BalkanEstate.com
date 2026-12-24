import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { useTranslation } from 'react-i18next';
import type { Message } from '@/src/shared/types';
import { useAppContext } from '@/src/app/providers/AppContext';
import { useNotification } from '@/src/shared/hooks/useNotification';
import { sendChatMessage, uploadChatImage } from '../../data/conversationApi';

/** How long the "sensitive details" alert stays up. */
const ALERT_MS = 5000;

/**
 * Sending: the photo is uploaded first, then the message; the saved copy is
 * listed once and handed to the app. A flagged message shows the alert for a
 * few seconds. A failure shows an error and rethrows, so the box keeps the text.
 */
export function useSendChatMessage(conversationId: string, setMessages: Dispatch<SetStateAction<Message[]>>) {
  const { t } = useTranslation(['messages']);
  const { dispatch } = useAppContext();
  const { error } = useNotification();
  const [showSecurityAlert, setShowSecurityAlert] = useState(false);
  const alertTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (alertTimer.current) clearTimeout(alertTimer.current); }, []);

  const send = async (text: string, imageFile?: File) => {
    let imageUrl: string | undefined;
    if (imageFile) {
      try {
        imageUrl = await uploadChatImage(conversationId, imageFile);
      } catch (err) {
        await error(t('inbox.errorTitle', 'Error'), t('inbox.failedToUploadImage'));
        throw err;
      }
    }
    try {
      const result = await sendChatMessage(conversationId, { text: text || '', imageUrl });
      setMessages((prev) => (prev.some((m) => m.id === result.message.id) ? prev : [...prev, result.message]));
      dispatch({ type: 'ADD_MESSAGE', payload: { conversationId, message: result.message } });
      if (result.securityWarnings && result.securityWarnings.length > 0) {
        setShowSecurityAlert(true);
        if (alertTimer.current) clearTimeout(alertTimer.current);
        alertTimer.current = setTimeout(() => setShowSecurityAlert(false), ALERT_MS);
      }
    } catch (err) {
      await error(t('inbox.errorTitle', 'Error'), t('inbox.failedToSendMessage'));
      throw err;
    }
  };

  return { send, showSecurityAlert };
}
