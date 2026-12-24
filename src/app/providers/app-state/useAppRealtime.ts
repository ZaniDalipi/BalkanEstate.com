import { Dispatch, useEffect } from 'react';
import type { AppAction, AppState } from '../../../shared/types/models';
import { socketService } from '../../../infrastructure/realtime/socketService';
import { tokenService } from '../../../infrastructure/api/tokenService';
import { notificationService } from '../../../features/notifications';
import { conversationActions, useActiveConversationId, useConversations } from '../../../features/messaging';
import { senderIdOf, userChangeFor, type UserUpdateEvent } from './realtimeEvents';

/** Session expiry, incoming messages and agency events for the signed-in user. */
export const useAppRealtime = (state: AppState, dispatch: Dispatch<AppAction>) => {
  const { currentUser } = state;
  const conversations = useConversations();
  const activeConversationId = useActiveConversationId();

  useEffect(() => {
    tokenService.onSessionExpired(() => {
      socketService.disconnect();
      dispatch({ type: 'SESSION_EXPIRED' }); // shows the window and clears the session
      notificationService.showNotification('Session Expired', {
        body: 'Your session has expired. Please log in again.', tag: 'session-expired',
      });
    });
  }, [dispatch]);

  // A message in any conversation: count it unread unless the user is reading
  // that conversation, and show a browser notification when allowed.
  useEffect(() => {
    if (!currentUser) return;
    const userId = currentUser.id;
    return socketService.onAnyMessage(({ conversationId, message }) => {
      if (String(senderIdOf(message)) === String(userId)) return;
      const isViewingConversation =
        !document.hidden && window.location.pathname.includes('inbox') && activeConversationId === conversationId;
      if (isViewingConversation) return;
      conversationActions.countUnread(conversationId, userId);
      if (Notification.permission === 'granted') {
        const conv = conversations.find((c) => c.id === conversationId);
        const senderName = conv
          ? (String(conv.buyerId) === String(userId) ? conv.seller?.name : conv.buyer?.name) || 'Someone'
          : 'Someone';
        notificationService.showNotification(`New message from ${senderName}`, {
          body: message.text || '[Image]', tag: `msg-${conversationId}`, requireInteraction: false,
        });
      }
    });
  }, [currentUser, activeConversationId, conversations]);

  // Agency joined or left (the left event may also downgrade the plan).
  useEffect(() => {
    if (!currentUser) return;
    return socketService.onUserUpdate((raw) => {
      const data = raw as UserUpdateEvent;
      const change = userChangeFor(data);
      if (!change) return;
      dispatch({ type: 'UPDATE_USER', payload: change });
      if (data.type === 'agency-joined') {
        notificationService.showNotification('Agency Joined!', {
          body: data.message || `You have joined ${data.agency?.name}!`, tag: 'agency-joined',
        });
        return;
      }
      // SubscriptionManagement drops the agency plan it shows.
      if (data.subscriptionRevoked) window.dispatchEvent(new Event('subscriptionRevoked'));
      notificationService.showNotification('Agency Left', {
        body: data.message || 'You have left your agency', tag: 'agency-left',
      });
    });
  }, [currentUser, dispatch]);
};
