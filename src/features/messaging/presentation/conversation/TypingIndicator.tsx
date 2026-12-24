import React from 'react';
import { useTranslation } from 'react-i18next';
import UserAvatar from '@/src/shared/components/avatar/UserAvatar';
import type { ChatPerson } from '../../domain/participants';

/** Three bouncing dots beside the seller's face (the face is the seller's, as before). */
const TypingIndicator: React.FC<{ seller: ChatPerson; hasSellerName: boolean }> = ({ seller, hasSellerName }) => {
  const { t } = useTranslation(['messages']);
  return (
    <div className="flex items-end gap-1.5 sm:gap-2 justify-start ">
      <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full overflow-hidden flex-shrink-0 bg-neutral-100 ring-2 ring-primary ring-opacity-50">
        <UserAvatar
          src={seller.avatarUrl}
          alt={hasSellerName ? seller.name : t('messages:ui.conversationView.seller', 'Seller')}
          gender={seller.gender}
          seed={seller.id}
          avatarOptions={seller.avatarOptions}
          width={64}
          className="w-full h-full object-cover"
        />
      </div>
      <div className="bg-neutral-100 p-2.5 sm:p-3 rounded-2xl rounded-bl-lg shadow-sm">
        <div className="flex gap-1">
          <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
          <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
          <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
        </div>
      </div>
    </div>
  );
};

export default TypingIndicator;
