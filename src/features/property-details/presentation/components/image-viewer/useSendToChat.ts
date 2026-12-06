import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAppContext } from '@/context/AppContext';
import { createConversation, sendMessage, uploadMessageImage } from '../../../../../../services/apiService';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';

/**
 * Send the annotated photo to the listing's conversation: find it (or start one),
 * upload the image, send it as a message, then open the inbox on that conversation.
 */
export function useSendToChat(
  propertyId: string | undefined,
  buildAnnotatedCanvas: () => HTMLCanvasElement | null,
  onClose: () => void,
) {
  const { t } = useTranslation(['property']);
  const { state, dispatch } = useAppContext();
  const [isSending, setIsSending] = useState(false);

  const send = useCallback(async () => {
    if (!propertyId || isSending) return;
    const off = buildAnnotatedCanvas();
    if (!off) return;
    const showError = () => dispatch({ type: 'SHOW_ALERT', payload: { type: 'error', title: t('property:imageViewer.annotate.sendError', 'Error'), message: t('property:imageViewer.annotate.sendFailed', 'Failed to send annotated image.') } });
    setIsSending(true);
    try {
      off.toBlob(async (blob) => {
        if (!blob) { setIsSending(false); return; }
        try {
          let convId = state.conversations?.find((c: { property?: { id: string }; id: string }) => c.property?.id === propertyId)?.id;
          if (!convId) {
            const newConv = await createConversation(propertyId);
            convId = newConv.id;
            dispatch({ type: 'CREATE_CONVERSATION', payload: newConv });
          }
          const file = new File([blob], 'annotated-property.png', { type: 'image/png' });
          const imageUrl = await uploadMessageImage(convId, file);
          await sendMessage(convId, {
            id: `msg-${Date.now()}`,
            text: '',
            imageUrl,
            senderId: state.currentUser?.id || '',
            timestamp: Date.now(),
            isRead: false,
          } as Parameters<typeof sendMessage>[1]);
          dispatch({ type: 'SET_ACTIVE_CONVERSATION', payload: convId });
          navigate(paths.inbox());
          onClose();
        } catch (err) {
          console.error('Failed to send annotated image:', err);
          showError();
          setIsSending(false);
        }
      }, 'image/png');
    } catch (err) {
      console.error('Failed to export canvas:', err);
      showError();
      setIsSending(false);
    }
  }, [propertyId, isSending, buildAnnotatedCanvas, state, dispatch, onClose, t]);

  return { isSending, send };
}
