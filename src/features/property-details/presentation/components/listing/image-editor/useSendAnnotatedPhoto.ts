import { useState } from 'react';
import type React from 'react';
import { useTranslation } from 'react-i18next';
import { conversationActions, conversationsNow, createConversation, sendChatMessage as sendMessage, uploadChatImage as uploadMessageImage } from '@/src/features/messaging';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { dialogActions } from '@/src/app/store/dialogsStore';

/**
 * Send the annotated photo to the seller: into the listing's conversation
 * (started if there is none) as an image with a short question. Then the
 * success dialog offers to open the chat.
 */
export function useSendAnnotatedPhoto(propertyId: string, canvasRef: React.RefObject<HTMLCanvasElement>, onClose: () => void) {
  const { t } = useTranslation(['modals']);
  const [isSending, setIsSending] = useState(false);
  const [showSuccessDialog, setShowSuccessDialog] = useState(false);
  const [sentConversationId, setSentConversationId] = useState<string | null>(null);

  const showError = () => dialogActions.showAlert({
    type: 'error',
    title: t('common:error'),
    message: t('imageEditor.failedToSend'),
  });

  const send = async () => {
    if (isSending) return;
    try {
      const canvas = canvasRef.current;
      if (!canvas) return;
      setIsSending(true);
      canvas.toBlob(async (blob) => {
        if (!blob) {
          setIsSending(false);
          return;
        }
        try {
          let conversationId = conversationsNow().conversations.find(c => c.property?.id === propertyId)?.id;
          if (!conversationId) {
            const newConv = await createConversation(propertyId);
            conversationId = newConv.id;
            // In the global list too, so the inbox has it.
            conversationActions.add(newConv);
          }
          const file = new File([blob], 'annotated-image.png', { type: 'image/png' });
          const uploadedImageUrl = await uploadMessageImage(conversationId, file);
          await sendMessage(conversationId, {
            text: t('property:ui.imageEditorModal.iHaveSomeQuestionsAbout', 'I have some questions about this property. Please see my annotations:'),
            imageUrl: uploadedImageUrl,
          });
          setSentConversationId(conversationId);
          setShowSuccessDialog(true);
        } catch {
          showError();
        } finally {
          setIsSending(false);
        }
      }, 'image/png');
    } catch {
      showError();
      setIsSending(false);
    }
  };

  const goToChat = () => {
    if (sentConversationId) {
      conversationActions.setActive(sentConversationId);
      navigate(paths.inbox());
    }
    onClose();
  };

  const closeAfterSending = () => {
    setShowSuccessDialog(false);
    onClose();
  };

  return { isSending, send, showSuccessDialog, goToChat, closeAfterSending };
}
