import type { Conversation } from '../../../shared/types/models';
import type { SliceReducer } from './sliceReducer';

const mapOne = (list: Conversation[], id: string, change: (c: Conversation) => Conversation) =>
  list.map((c) => (c.id === id ? change(c) : c));

/** The signed-in user's conversations, their messages and unread counts. */
export const conversationsReducer: SliceReducer = (state, action) => {
  switch (action.type) {
    case 'CREATE_CONVERSATION':
      if (state.conversations.some((c) => c.id === action.payload.id)) return state;
      return { ...state, conversations: [action.payload, ...state.conversations] };
    case 'DELETE_CONVERSATION': {
      const activeConversationId = state.activeConversationId === action.payload ? null : state.activeConversationId;
      return { ...state, conversations: state.conversations.filter((c) => c.id !== action.payload), activeConversationId };
    }
    case 'SET_ACTIVE_CONVERSATION':
      return { ...state, activeConversationId: action.payload };
    case 'ADD_MESSAGE': {
      const { conversationId, message } = action.payload;
      return {
        ...state,
        conversations: mapOne(state.conversations, conversationId, (c) =>
          c.messages.some((m) => m.id === message.id) ? c : { ...c, messages: [...c.messages, message] }),
      };
    }
    case 'CREATE_OR_ADD_MESSAGE': {
      const { propertyId, message } = action.payload;
      const existing = state.conversations.find((c) => c.propertyId === propertyId);
      if (existing) {
        return { ...state, conversations: mapOne(state.conversations, existing.id, (c) => ({ ...c, messages: [...c.messages, message] })) };
      }
      const property = state.properties.find((p) => p.id === propertyId);
      if (!property || !state.currentUser) return state;
      const started: Conversation = {
        id: `conv-${Date.now()}`,
        propertyId,
        buyerId: state.currentUser.id,
        sellerId: property.sellerId,
        participants: [state.currentUser.id, property.sellerId],
        messages: [message],
        createdAt: Date.now(),
        isRead: false,
        buyerUnreadCount: 0,
        sellerUnreadCount: 1,
      };
      return { ...state, conversations: [started, ...state.conversations] };
    }
    case 'MARK_CONVERSATION_AS_READ': {
      const userId = state.currentUser?.id;
      return {
        ...state,
        conversations: mapOne(state.conversations, action.payload, (c) => {
          const isBuyer = String(c.buyerId) === String(userId);
          return {
            ...c,
            messages: c.messages.map((m) => ({ ...m, isRead: true })),
            buyerUnreadCount: isBuyer ? 0 : c.buyerUnreadCount,
            sellerUnreadCount: !isBuyer ? 0 : c.sellerUnreadCount,
          };
        }),
      };
    }
    case 'INCREMENT_CONVERSATION_UNREAD': {
      const { conversationId, forUserId } = action.payload;
      return {
        ...state,
        conversations: mapOne(state.conversations, conversationId, (c) => {
          const isBuyer = String(c.buyerId) === String(forUserId);
          return {
            ...c,
            buyerUnreadCount: isBuyer ? (c.buyerUnreadCount || 0) + 1 : c.buyerUnreadCount,
            sellerUnreadCount: !isBuyer ? (c.sellerUnreadCount || 0) + 1 : c.sellerUnreadCount,
          };
        }),
      };
    }
    default:
      return null;
  }
};
