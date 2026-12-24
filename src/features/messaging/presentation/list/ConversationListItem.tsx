import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Conversation } from '@/src/shared/types';
import { useAppContext } from '@/src/app/providers/AppContext';
import { useLoadedListings } from '@/src/features/properties';
import { conversationActions } from '../state/conversationsStore';
import { SoftIcon } from '@/src/shared/illustrations';
import { markConversationRead } from '../../data/conversationApi';
import { isBuyerIn, rowStatus } from '../../domain/participants';
import { formatRelativeTime } from '../../domain/relativeTime';
import { DoubleTick } from './ReadTicks';
import RowThumbnail from './RowThumbnail';

interface ConversationListItemProps {
  conversation: Conversation;
  isSelected: boolean;
  onSelect: () => void;
}

/** One row: listing or person, place, time, last message with a read receipt, unread badge. */
const ConversationListItem: React.FC<ConversationListItemProps> = ({ conversation, isSelected, onSelect }) => {
  const { t } = useTranslation(['messages']);
  const { state } = useAppContext();
  const listings = useLoadedListings();
  const property = conversation.property || listings.find((p) => p.id === conversation.propertyId);
  const currentUserId = state.currentUser?.id;
  const status = rowStatus(conversation, currentUserId);
  const isBuyer = isBuyerIn(conversation, currentUserId);
  const otherPerson = isBuyer ? conversation.seller : conversation.buyer;
  const otherPersonName = isBuyer
    ? (conversation.seller?.name || property?.seller?.name || t('messages:inbox.seller', 'Seller'))
    : (conversation.buyer?.name || t('messages:inbox.buyer', 'Buyer'));
  const { lastMessage, hasUnread } = status;

  const handleClick = () => {
    onSelect();
    if (hasUnread) {
      conversationActions.markRead(conversation.id, currentUserId);
      markConversationRead(conversation.id).catch(() => undefined);
    }
  };

  const displayTitle = property ? (property.title || property.address) : otherPersonName;
  const displaySubtitle = property
    ? `${property.address ? `${property.address}, ` : ''}${property.city}, ${property.country}`
    : (conversation.seller?.role === 'agent'
      ? t('messages:inbox.directAgentConversation', 'Direct Agent Conversation')
      : t('messages:inbox.directConversation', 'Direct Conversation'));

  return (
    <button
      onClick={handleClick}
      className={`w-full text-left px-4 py-3.5 flex items-center gap-3 transition-all duration-150 border-b border-neutral-100 ${
        isSelected ? 'bg-primary/8 border-l-2 border-l-primary' : hasUnread ? 'bg-blue-50/50 hover:bg-blue-50' : 'hover:bg-neutral-50'
      }`}
    >
      <RowThumbnail property={property} otherPerson={otherPerson} otherPersonName={otherPersonName} unreadCount={status.unreadCount} />
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2 mb-0.5">
          <p className={`text-sm truncate ${
            hasUnread ? 'font-bold text-neutral-900' : isSelected ? 'font-semibold text-primary-dark' : 'font-semibold text-neutral-800'
          }`}>
            {displayTitle}
          </p>
          <span className={`text-[11px] flex-shrink-0 ${hasUnread ? 'text-primary font-semibold' : 'text-neutral-400'}`}>
            {formatRelativeTime(status.timestamp)}
          </span>
        </div>
        <p className="text-xs text-neutral-500 truncate mb-0.5">{displaySubtitle}</p>
        {lastMessage && (
          <div className="flex items-center justify-between gap-2">
            <p className={`text-xs truncate flex-1 ${hasUnread ? 'font-semibold text-neutral-800' : 'text-neutral-500'}`}>
              <span className={`${status.lastMessageByMe ? 'text-neutral-400' : ''}`}>
                {status.lastMessageByMe ? `${t('messages:inbox.you', 'You')}: ` : `${otherPersonName}: `}
              </span>
              {lastMessage.text || (
                <><SoftIcon name="photo" className="inline-block w-4 h-4 mr-0.5 align-[-3px]" />{t('messages:inbox.image', 'Image')}</>
              )}
            </p>
            {status.lastMessageByMe && !hasUnread && (
              <span className="flex-shrink-0">
                <DoubleTick read={status.messageRead} />
              </span>
            )}
          </div>
        )}
      </div>
    </button>
  );
};

export default ConversationListItem;
