import React from 'react';
import { useTranslation } from 'react-i18next';
import { useAppContext } from '@/src/app/providers/AppContext';
import { useLoadedListings, useLoadingListings } from '@/src/features/properties';
import { useActiveConversationId, useConversations } from '../state/conversationsStore';
import { SEO } from '@/src/shared/components/seo';
import { inboxState } from '../../domain/inboxLayout';
import ConversationList from '../list/ConversationList';
import ConversationView from '../conversation/ConversationView';
import { EmptyInbox, InboxWaiting, SignedOutInbox } from '../inbox/InboxNotices';
import { useInboxSelection } from '../inbox/useInboxSelection';
import { dialogActions } from '@/src/app/store/dialogsStore';

/** The inbox: the conversation list beside the open conversation (one at a time on a phone). */
const InboxPage: React.FC = () => {
  const { t } = useTranslation(['messages']);
  const { state } = useAppContext();
  const { isAuthenticated } = state;
  const properties = useLoadedListings();
  const isLoadingProperties = useLoadingListings();
  const conversations = useConversations();
  const activeConversationId = useActiveConversationId();
  const { isPhone, selectedId, setSelectedId, selected } = useInboxSelection();

  switch (inboxState(isAuthenticated, conversations.length, activeConversationId)) {
    case 'signed-out':
      return <SignedOutInbox onSignIn={() => dialogActions.openAuth()} />;
    case 'empty':
      return <EmptyInbox featured={properties.slice(0, 3)} isLoading={isLoadingProperties} />;
    case 'creating':
      return <InboxWaiting label={t('messages:inbox.creatingConversation')} className="min-h-[calc(100vh-64px)] w-full flex items-center justify-center" />;
    default:
      break;
  }

  return (
    <div className="h-[calc(100vh-64px)] md:h-[calc(100vh-64px)] w-full flex flex-col bg-neutral-50">
      <SEO title={t('messages:inbox.inboxTitle')} description={t('messages:inbox.communicateWithSellers')} noindex={true} />
      <main className="flex-1 flex flex-row overflow-hidden min-h-0">
        <div className={`
                    ${isPhone && selectedId ? 'hidden' : 'flex'}
                    flex-col w-full md:w-80 lg:w-96 h-full flex-shrink-0 bg-white border-r border-neutral-200
                `}>
          <ConversationList conversations={conversations} selectedConversationId={selectedId} onSelectConversation={setSelectedId} />
        </div>
        <div className={`
                    ${isPhone && !selectedId ? 'hidden' : 'flex'}
                    flex-col flex-1 h-full min-w-0
                `}>
          {selected ? (
            <ConversationView conversation={selected} onBack={() => isPhone && setSelectedId(null)} />
          ) : activeConversationId ? (
            <InboxWaiting label={t('messages:inbox.loadingConversation')} className="h-full flex items-center justify-center text-center p-4" />
          ) : (
            <div className="h-full hidden md:flex items-center justify-center text-center text-neutral-500 p-4">
              <p className="text-sm sm:text-base">{t('messages:inbox.selectConversation')}</p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default InboxPage;
