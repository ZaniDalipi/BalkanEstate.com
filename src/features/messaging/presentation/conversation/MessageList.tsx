import React, { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import type { Conversation, Message, Property } from '@/src/shared/types';
import { isOwnMessage } from '../../domain/messageMapper';
import { authorOf, sellerOf } from '../../domain/participants';
import MessageBubble from './MessageBubble';
import TypingIndicator from './TypingIndicator';

interface MessageListProps {
  conversation: Conversation;
  property: Property | undefined;
  currentUserId: string | undefined;
  messages: Message[];
  isLoading: boolean;
  isTyping: boolean;
}

/** The thread, scrolled to the newest message; a spinner while it loads; a hint when empty. */
const MessageList: React.FC<MessageListProps> = ({ conversation, property, currentUserId, messages, isLoading, isTyping }) => {
  const { t } = useTranslation(['messages']);
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);
  const seller = sellerOf(conversation, property);

  return (
    <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-3 sm:space-y-4 min-h-0">
      {isLoading ? (
        <div className="flex justify-center items-center h-full">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      ) : messages.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-full text-neutral-400">
          <p className="text-xs sm:text-sm text-center px-4">{t('inbox.noMessages')} {t('inbox.noMessagesHint')}</p>
        </div>
      ) : (
        <>
          {messages.map((message) => (
            <MessageBubble
              key={message.id}
              message={message}
              author={isOwnMessage(message, currentUserId) ? null : authorOf(conversation, property, currentUserId)}
            />
          ))}
          {isTyping && (
            <TypingIndicator seller={seller} hasSellerName={Boolean(conversation.seller?.name || property?.seller?.name)} />
          )}
        </>
      )}
      <div ref={endRef} />
    </div>
  );
};

export default MessageList;
