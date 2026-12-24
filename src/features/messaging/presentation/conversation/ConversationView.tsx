import React from 'react';
import type { Conversation } from '@/src/shared/types';
import { useAppContext } from '@/src/app/providers/AppContext';
import { useLoadedListings } from '@/src/features/properties';
import { socketService } from '@/src/infrastructure/realtime/socketService';
import MessageInput from '../compose/MessageInput';
import ConversationHeader from './ConversationHeader';
import SecurityBanners from './SecurityBanners';
import MessageList from './MessageList';
import QuickReplies from './QuickReplies';
import { useConversationMessages } from './useConversationMessages';
import { useSendChatMessage } from './useSendChatMessage';
import { useConversationActions } from './useConversationActions';

interface ConversationViewProps {
  conversation: Conversation;
  onBack?: () => void;
}

/** One conversation: header, safety notices, the thread, quick replies and the message box. */
const ConversationView: React.FC<ConversationViewProps> = ({ conversation, onBack }) => {
  const { state } = useAppContext();
  const listings = useLoadedListings();
  const currentUserId = state.currentUser?.id;
  const property = conversation.property || listings.find((p) => p.id === conversation.propertyId);
  const thread = useConversationMessages(conversation, property);
  const { send, showSecurityAlert } = useSendChatMessage(conversation.id, thread.setMessages);
  const { openProperty, remove } = useConversationActions(conversation.id, onBack);

  return (
    <div className="h-full flex flex-col bg-white">
      <ConversationHeader
        conversation={conversation}
        property={property}
        currentUserId={currentUserId}
        onBack={onBack}
        onOpenProperty={openProperty}
        onDelete={remove}
      />
      <SecurityBanners showAlert={showSecurityAlert} warning={thread.securityWarning} />
      <MessageList
        conversation={conversation}
        property={property}
        currentUserId={currentUserId}
        messages={thread.messages}
        isLoading={thread.isLoading}
        isTyping={thread.isTyping}
      />
      {/* A failure is already shown as an error dialog. */}
      <QuickReplies onSend={(text) => { send(text).catch(() => undefined); }} />
      <div className="p-2 sm:p-3 border-t border-neutral-200 flex-shrink-0 bg-neutral-50">
        <MessageInput
          onSendMessage={send}
          onTyping={(typing) => socketService.sendTyping(conversation.id, typing)}
          disabled={thread.isLoading}
        />
      </div>
    </div>
  );
};

export default ConversationView;
