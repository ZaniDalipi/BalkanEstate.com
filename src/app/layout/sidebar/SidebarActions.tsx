import React from 'react';
import { useTranslation } from 'react-i18next';
import type { AppView } from '@/src/shared/types/models';
import { NavImage } from './NavImage';
import { preloadHandlers } from './navPreload';

interface Props {
  activeView: AppView;
  isAuthenticated: boolean;
  totalUnreadCount: number;
  onNavClick: (view: AppView) => void;
  onNewListing: () => void;
  onSubscription: () => void;
}

/** New listing, plans, analytics (signed in) and the inbox with its unread count. */
export const SidebarActions: React.FC<Props> = ({ activeView, isAuthenticated, totalUnreadCount, onNavClick, onNewListing, onSubscription }) => {
  const { t } = useTranslation(['nav', 'common', 'auth']);
  return (
     <div className="px-1.5 pt-1.5 mt-1.5 border-t border-neutral-100 space-y-0.5">
        <button
            onClick={onNewListing}
            {...preloadHandlers('create-listing')}
            className="flex items-center gap-2.5 px-3 py-3 landscape:py-1.5 rounded-lg font-semibold transition-colors w-full text-white bg-secondary min-h-[44px] landscape:min-h-[36px] hover:bg-opacity-90 md:justify-center group-hover:md:justify-start"
            aria-label={t('nav:createNewListing', 'Create a new listing')}
        >
            <div className="w-5 h-5 flex-shrink-0" aria-hidden="true"><NavImage name="new-listing" /></div>
            <span className="dock-label md:hidden group-hover:md:inline whitespace-nowrap text-sm">+ {t('nav:newListing')}</span>
        </button>
        <button
            onClick={onSubscription}
            {...preloadHandlers('pricing')}
            className={`flex items-center gap-2.5 px-3 py-3 landscape:py-1.5 rounded-lg font-semibold transition-colors w-full text-left min-h-[44px] landscape:min-h-[36px] md:justify-center group-hover:md:justify-start text-neutral-700 hover:bg-neutral-100`}
            aria-label={t('nav:viewSubscription', 'View subscription plans')}
        >
            <div className="w-5 h-5 flex-shrink-0" aria-hidden="true"><NavImage name="subscription" /></div>
            <span className="dock-label md:hidden group-hover:md:inline whitespace-nowrap text-sm">{t('nav:subscription')}</span>
        </button>
        {isAuthenticated && (
            <button
                onClick={() => onNavClick('analytics')}
                {...preloadHandlers('analytics')}
                className={`flex items-center gap-2.5 px-3 py-3 landscape:py-1.5 rounded-lg font-semibold transition-colors w-full text-left min-h-[44px] landscape:min-h-[36px] md:justify-center group-hover:md:justify-start ${
                    activeView === 'analytics'
                        ? 'bg-primary-light text-primary-dark'
                        : 'text-neutral-700 hover:bg-neutral-100'
                }`}
                aria-label={t('nav:viewAnalytics', 'View analytics dashboard')}
                aria-current={activeView === 'analytics' ? 'page' : undefined}
            >
                <div className="w-5 h-5 flex-shrink-0" aria-hidden="true">
                    <NavImage name="analytics" />
                </div>
                <span className="dock-label md:hidden group-hover:md:inline whitespace-nowrap text-sm">{t('nav:analytics')}</span>
            </button>
        )}
        <button
            onClick={() => onNavClick('inbox')}
            {...preloadHandlers('inbox')}
            className={`flex items-center gap-2.5 px-3 py-3 landscape:py-1.5 rounded-lg font-semibold transition-colors w-full text-left min-h-[44px] landscape:min-h-[36px] md:justify-center group-hover:md:justify-start relative ${
                activeView === 'inbox'
                    ? 'bg-primary-light text-primary-dark'
                    : 'text-neutral-700 hover:bg-neutral-100'
            }`}
            aria-label={totalUnreadCount > 0 ? t('nav:inboxWithUnread', 'Inbox ({{count}} unread)', { count: totalUnreadCount }) : t('nav:inbox')}
            aria-current={activeView === 'inbox' ? 'page' : undefined}
        >
            <div className="w-5 h-5 flex-shrink-0 relative" aria-hidden="true">
                <NavImage name="inbox" />
                {totalUnreadCount > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 bg-red-500 text-white text-[10px] font-bold rounded-full min-w-[18px] h-[18px] flex items-center justify-center px-1 ring-2 ring-white shadow" aria-hidden="true">
                        {totalUnreadCount > 99 ? '99+' : totalUnreadCount}
                    </span>
                )}
            </div>
            <span className="dock-label md:hidden group-hover:md:inline whitespace-nowrap text-sm">{t('nav:inbox')}</span>
        </button>
    </div>
  );
};
