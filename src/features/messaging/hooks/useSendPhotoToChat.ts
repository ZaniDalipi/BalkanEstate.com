import { useCallback, useState } from 'react';
import { useAppContext } from '@/context/AppContext';
import { createConversation } from '@/services/apiService';
import { sendMessage, uploadMessageImage } from '@/src/features/conversations/api';

/** A photo as JPEG is a fraction of the PNG, so it is sent several times faster and looks the same. */
const photoFile = (canvas: HTMLCanvasElement): Promise<File> =>
  new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(new File([blob], 'annotated-property.jpg', { type: 'image/jpeg' })) : reject(new Error('The picture could not be made'))),
      'image/jpeg',
      0.9,
    );
  });

/**
 * Sends a photo somebody drew on into their chat about the listing, starting
 * the chat when there is none yet. Answers with the chat's id; throws when it
 * could not be sent.
 */
export function useSendPhotoToChat(propertyId: string | undefined) {
  const { state, dispatch } = useAppContext();
  const [isSending, setIsSending] = useState(false);
  const { conversations, currentUser } = state;

  const send = useCallback(async (canvas: HTMLCanvasElement, text = ''): Promise<string> => {
    if (!propertyId) throw new Error('No listing to ask about');
    setIsSending(true);
    try {
      const photo = photoFile(canvas);
      let conversationId = conversations?.find(
        (c) => c.property?.id === propertyId && String(c.buyerId) === String(currentUser?.id),
      )?.id;
      if (!conversationId) {
        const started = await createConversation(propertyId);
        conversationId = started.id;
        dispatch({ type: 'CREATE_CONVERSATION', payload: started });
      }
      const imageUrl = await uploadMessageImage(conversationId, await photo);
      const { message } = await sendMessage(conversationId, { text, imageUrl });
      dispatch({ type: 'ADD_MESSAGE', payload: { conversationId, message } });
      return conversationId;
    } finally {
      setIsSending(false);
    }
  }, [propertyId, conversations, currentUser?.id, dispatch]);

  return { send, isSending };
}
