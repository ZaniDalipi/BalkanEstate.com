import React, { useState } from 'react';
import type { ConversationParticipant, Property } from '@/src/shared/types';
import UserAvatar from '@/src/shared/components/avatar/UserAvatar';
import { SoftIcon } from '@/src/shared/illustrations';
import { unreadBadge } from '../../domain/participants';

interface RowThumbnailProps {
  property: Property | undefined;
  otherPerson: ConversationParticipant | undefined;
  otherPersonName: string;
  unreadCount: number;
}

/** The listing photo, or the other person's face for a direct conversation, with the unread badge. */
const RowThumbnail: React.FC<RowThumbnailProps> = ({ property, otherPerson, otherPersonName, unreadCount }) => {
  const resolvedImageUrl = property?.imageUrl || property?.images?.[0]?.url;
  const [imageError, setImageError] = useState(!resolvedImageUrl);
  return (
    <div className="relative flex-shrink-0">
      {!property ? (
        <div className="w-14 h-14 rounded-full overflow-hidden bg-primary/10">
          <UserAvatar
            src={otherPerson?.avatarUrl}
            alt={otherPersonName}
            gender={otherPerson?.gender}
            seed={otherPerson?.id || otherPersonName}
            avatarOptions={otherPerson?.avatarOptions}
            width={112}
            className="w-full h-full object-cover"
          />
        </div>
      ) : imageError ? (
        <div className="w-14 h-14 bg-gradient-to-br from-neutral-100 to-neutral-200 flex items-center justify-center rounded-xl">
          <SoftIcon name="building" className="w-10 h-10" />
        </div>
      ) : (
        <img
          src={resolvedImageUrl}
          alt={property.address}
          loading="lazy"
          decoding="async"
          className="w-14 h-14 object-cover rounded-xl"
          onError={() => setImageError(true)}
        />
      )}
      {unreadCount > 0 && (
        <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-5 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center px-1 shadow ring-2 ring-white">
          {unreadBadge(unreadCount)}
        </span>
      )}
    </div>
  );
};

export default RowThumbnail;
