import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Conversation, Property } from '@/src/shared/types';
import { formatPrice } from '@/src/shared/utils/currency';
import { ChevronLeftIcon, TrashIcon } from '@/src/shared/icons';
import { SoftIcon } from '@/src/shared/illustrations';
import UserAvatar from '@/src/shared/components/avatar/UserAvatar';

interface ConversationHeaderProps {
  conversation: Conversation;
  property: Property | undefined;
  currentUserId: string | undefined;
  onBack?: () => void;
  onOpenProperty: (property: Property) => void;
  onDelete: () => void;
}

/** The listing (or, for a direct conversation, the other person), with open and delete. */
const ConversationHeader: React.FC<ConversationHeaderProps> = ({ conversation, property, currentUserId, onBack, onOpenProperty, onDelete }) => {
  const { t } = useTranslation(['messages']);
  const resolvedImageUrl = property?.imageUrl || property?.images?.[0]?.url;
  const [imageError, setImageError] = useState(!resolvedImageUrl);
  const isBuyer = String(conversation.buyerId) === String(currentUserId);
  const otherParticipant = isBuyer ? conversation.seller : conversation.buyer;

  return (
    <div className="px-2 py-2 sm:p-3 border-b border-neutral-200 flex-shrink-0 flex items-center gap-2 sm:gap-3">
      {onBack && (
        <button onClick={onBack} className="p-1.5 sm:p-2 text-neutral-600 hover:bg-neutral-100 rounded-full md:hidden">
          <ChevronLeftIcon className="w-5 h-5 sm:w-6 sm:h-6" />
        </button>
      )}
      {!property ? (
        <div className="w-10 h-10 sm:w-12 sm:h-12 bg-primary/10 flex items-center justify-center rounded-lg flex-shrink-0">
          <UserAvatar
            src={otherParticipant?.avatarUrl}
            alt={otherParticipant?.name || ''}
            gender={otherParticipant?.gender}
            seed={otherParticipant?.id || otherParticipant?.name}
            avatarOptions={otherParticipant?.avatarOptions}
            width={96}
            className="w-full h-full object-cover rounded-lg"
          />
        </div>
      ) : imageError ? (
        <div className="w-10 h-10 sm:w-12 sm:h-12 bg-gradient-to-br from-neutral-200 to-neutral-300 flex items-center justify-center rounded-lg flex-shrink-0">
          <SoftIcon name="building" className="w-7 h-7 sm:w-9 sm:h-9" />
        </div>
      ) : (
        <img
          src={resolvedImageUrl}
          alt={property.address}
          loading="lazy"
          decoding="async"
          className="w-10 h-10 sm:w-12 sm:h-12 object-cover rounded-lg flex-shrink-0"
          onError={() => setImageError(true)}
        />
      )}
      <div className="flex-1 min-w-0">
        {!property ? (
          <>
            <p className="font-bold text-sm sm:text-base text-neutral-800 truncate">
              {otherParticipant?.name || t('inbox.directConversation', 'Direct Conversation')}
            </p>
            <p className="text-xs sm:text-sm text-neutral-500">
              {conversation.seller?.role === 'agent'
                ? t('inbox.directAgentConversation', 'Agent Conversation')
                : t('inbox.directConversation', 'Direct Conversation')}
            </p>
          </>
        ) : (
          <>
            <p className="font-bold text-sm sm:text-base text-neutral-800 truncate">{property.address}, {property.city}</p>
            <p className="text-xs sm:text-sm font-semibold text-primary">{formatPrice(property.price, property.country)}</p>
          </>
        )}
      </div>
      <div className="flex items-center gap-1 sm:gap-2 flex-shrink-0">
        {property && (
          <button
            onClick={() => onOpenProperty(property)}
            className="hidden sm:block px-3 py-1.5 text-xs sm:text-sm font-semibold bg-primary-light text-primary-dark rounded-full hover:bg-primary/20 transition-colors"
          >
            {t('inbox.viewProperty')}
          </button>
        )}
        <button
          onClick={onDelete}
          className="p-1.5 sm:p-2 text-red-600 hover:bg-red-50 rounded-full transition-colors"
          title={t('inbox.deleteConversation')}
        >
          <TrashIcon className="w-4 h-4 sm:w-5 sm:h-5" />
        </button>
      </div>
    </div>
  );
};

export default ConversationHeader;
