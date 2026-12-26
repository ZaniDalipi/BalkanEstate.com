import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Conversation, Property } from '@/types';
import UserAvatar from '@/components/shared/UserAvatar';
import { optimizeImageUrl } from '@/config/mediaConfig';
import { ChevronLeftIcon, TrashIcon } from '@/constants';
import { AppLink } from '@/src/app/router/AppLink';
import { paths } from '@/src/app/router/paths';
import { SoftIcon } from '@/src/shared/illustrations';
import { formatPrice } from '@/utils/currency';
import { generatePropertySlug } from '@/utils/slug';

const PICTURE = 'h-11 w-11 flex-shrink-0 rounded-lg sm:h-12 sm:w-12';
const ROUND = 'flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full transition-colors';

interface Props {
  conversation: Conversation;
  property?: Property;
  otherPerson?: Conversation['seller'] | Conversation['buyer'];
  onBack?: () => void;
  onDelete: () => void;
}

/** The listing a conversation is about; the whole of it opens the listing, and Back returns to this chat. */
const ListingLink: React.FC<{ property: Property }> = ({ property }) => {
  const { t } = useTranslation(['messages', 'property']);
  const photo = property.imageUrl || property.images?.[0]?.url;
  const [failed, setFailed] = useState(false);
  const place = [property.address, property.city].filter(Boolean).join(', ');
  return (
    <AppLink to={paths.property(generatePropertySlug(property))} navigateOptions={{ direction: 'up' }}
      aria-label={`${t('messages:inbox.viewProperty', 'View Property')}: ${property.title || place}`}
      className="group -m-1 flex min-h-[44px] min-w-0 flex-1 items-center gap-2 rounded-xl p-1 transition-colors hover:bg-neutral-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary sm:gap-3">
      {photo && !failed ? (
        <img src={optimizeImageUrl(photo, { width: 160 }) || photo} alt="" decoding="async" onError={() => setFailed(true)} className={`${PICTURE} object-cover`} />
      ) : (
        <span className={`${PICTURE} flex items-center justify-center bg-neutral-200`}><SoftIcon name="building" className="h-8 w-8" /></span>
      )}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-bold text-neutral-800 group-hover:text-primary sm:text-base">{property.title || place}</span>
        {property.title && place && <span className="block truncate text-xs text-neutral-500">{place}</span>}
        <span className="block truncate text-xs font-semibold text-primary sm:text-sm">
          {property.isNegotiable ? t('property:byNegotiation', 'By Negotiation') : formatPrice(property.price, property.country)}
        </span>
      </span>
      <ChevronLeftIcon aria-hidden="true" className="h-5 w-5 flex-shrink-0 rotate-180 text-neutral-400 group-hover:text-primary" />
    </AppLink>
  );
};

/** On top of an open conversation. It leaves room for the bar that floats in the corner of wide screens. */
const ConversationHeader: React.FC<Props> = ({ conversation, property, otherPerson, onBack, onDelete }) => {
  const { t } = useTranslation(['messages', 'common']);
  const isAgent = conversation.seller?.role === 'agent';
  return (
    <div className="flex-shrink-0 border-b border-neutral-200 md:pt-[4.5rem] xl:pr-[var(--floating-header-w,0px)] xl:pt-0 landscape:pr-[var(--floating-header-w,0px)] landscape:pt-0">
      <div className="flex items-center gap-2 px-2 py-2 sm:gap-3 sm:p-3">
        {onBack && (
          <button type="button" onClick={onBack} aria-label={t('common:back', 'Back')} className={`${ROUND} text-neutral-600 hover:bg-neutral-100 md:hidden`}>
            <ChevronLeftIcon className="h-6 w-6" />
          </button>
        )}
        {property ? <ListingLink key={property.id} property={property} /> : (
          <>
            <div className={`${PICTURE} bg-primary/10`}>
              <UserAvatar src={otherPerson?.avatarUrl} alt={otherPerson?.name || ''} gender={otherPerson?.gender} seed={otherPerson?.id || otherPerson?.name}
                avatarOptions={otherPerson?.avatarOptions} width={96} className="h-full w-full rounded-lg object-cover" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-neutral-800 sm:text-base">{otherPerson?.name || t('messages:inbox.directConversation', 'Direct Conversation')}</p>
              <p className="text-xs text-neutral-500 sm:text-sm">
                {isAgent ? t('messages:inbox.directAgentConversation', 'Agent Conversation') : t('messages:inbox.directConversation', 'Direct Conversation')}
              </p>
            </div>
          </>
        )}
        <button type="button" onClick={onDelete} aria-label={t('messages:inbox.deleteConversation', 'Delete conversation')} title={t('messages:inbox.deleteConversation', 'Delete conversation')} className={`${ROUND} text-red-600 hover:bg-red-50`}>
          <TrashIcon className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
};

export default ConversationHeader;
