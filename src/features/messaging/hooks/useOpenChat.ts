import { useCallback, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAppContext } from '@/context/AppContext';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';

const pathOf = (id: string) => paths.inbox({ chat: id });

/**
 * Which conversation is open. The address holds it, so Back from the listing
 * or a reload shows the same chat. On phones, where the chat covers the list,
 * opening one is a step that Back undoes.
 */
export function useOpenChat(isPhone: boolean) {
  const { state: { conversations, activeConversationId }, dispatch } = useAppContext();
  const [params] = useSearchParams();
  const chosen = params.get('chat');
  const known = conversations.some((c) => c.id === chosen);

  const open = useCallback((id: string) => {
    navigate(pathOf(id), { replace: !isPhone, inPage: true });
  }, [isPhone]);

  // Sent here to a certain conversation, by "Message" on a listing for example
  const sentTo = activeConversationId && conversations.some((c) => c.id === activeConversationId) ? activeConversationId : null;
  useEffect(() => {
    if (!sentTo) return;
    navigate(pathOf(sentTo), { replace: true, inPage: true });
    dispatch({ type: 'SET_ACTIVE_CONVERSATION', payload: null });
  }, [sentTo, dispatch]);

  // Beside the list there is always one open
  const first = conversations[0]?.id;
  useEffect(() => {
    if (!isPhone && !known && first && !activeConversationId) navigate(pathOf(first), { replace: true, inPage: true });
  }, [isPhone, known, first, activeConversationId]);

  /** To the list. Beside it, the first conversation takes the place of a closed one. */
  const close = useCallback(() => navigate(paths.inbox(), { replace: true, inPage: true }), []);
  return { openId: known ? chosen : null, open, close };
}
