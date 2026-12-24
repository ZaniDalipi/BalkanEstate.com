import React from 'react';
import type { Message } from '@/src/shared/types';
import UserAvatar from '@/src/shared/components/avatar/UserAvatar';
import type { ChatPerson } from '../../domain/participants';
import MessageImage from './MessageImage';

/** One message: mine on the right; theirs on the left with their face. */
const MessageBubble: React.FC<{ message: Message; author: ChatPerson | null }> = ({ message, author }) => {
  const mine = author === null;
  return (
    <div className={`flex items-end gap-1.5 sm:gap-2 ${mine ? 'justify-end' : 'justify-start'}`}>
      {author && (
        <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full overflow-hidden flex-shrink-0 bg-neutral-100 ring-2 ring-white/60 shadow-sm">
          <UserAvatar
            src={author.avatarUrl}
            alt={author.name}
            gender={author.gender}
            seed={author.id || author.name}
            avatarOptions={author.avatarOptions}
            width={64}
            className="w-full h-full object-cover"
          />
        </div>
      )}
      <div className={`max-w-[75%] sm:max-w-md p-2.5 sm:p-3 rounded-2xl shadow-sm ${mine
        ? 'bg-primary text-white rounded-br-lg'
        : 'bg-neutral-100 text-neutral-800 rounded-bl-lg'
      }`}>
        {message.text && <p className="text-xs sm:text-sm whitespace-pre-wrap break-words">{message.text}</p>}
        {message.imageUrl && (
          <div className={message.text ? 'mt-2' : ''}>
            <MessageImage imageUrl={message.imageUrl} />
          </div>
        )}
      </div>
    </div>
  );
};

export default MessageBubble;
