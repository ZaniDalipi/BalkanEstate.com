import React from 'react';
import { useTranslation } from 'react-i18next';
import type { User } from '@/src/shared/types/models';
import { AdjustmentsHorizontalIcon, Bars3Icon } from '@/src/shared/icons';
import { optimizeImageUrl } from '@/src/infrastructure/media/mediaConfig';
import DefaultAvatar from '@/src/shared/components/avatar/DefaultAvatar';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';

const ROUND_BUTTON = 'min-h-[44px] min-w-[44px] flex items-center justify-center flex-shrink-0 rounded-full hover:bg-neutral-100 active:bg-neutral-200 transition-colors touch-manipulation focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/50';

/**
 * The phone's floating search bar over the list and map: menu, the search
 * box (`children`), filters and, when signed in, the account. It clears the
 * notch and stops short of the floating header on md+.
 */
const FloatingSearchBar: React.FC<{
  onToggleSidebar: () => void;
  onOpenFilters: () => void;
  currentUser: User | null;
  isAuthenticated: boolean;
  children: React.ReactNode;
}> = ({ onToggleSidebar, onOpenFilters, currentUser, isAuthenticated, children }) => {
  const { t } = useTranslation(['search']);
  return (
    <div
      data-map-overlay
      className="absolute top-0 left-0 right-0 z-[100] pb-2 landscape:pb-1.5 pointer-events-none"
      style={{
        paddingTop: 'var(--floating-search-top-pad)',
        paddingLeft: 'calc(env(safe-area-inset-left, 0px) + 8px)',
        paddingRight: 'max(calc(env(safe-area-inset-right, 0px) + 8px), var(--floating-header-w, 0px))',
      }}
    >
      <div className="pointer-events-auto w-full space-y-2">
        <div
          className="w-full bg-white/60 backdrop-blur-md rounded-full p-1 flex items-center gap-0.5 sm:gap-1 border border-white/40"
          style={{ boxShadow: '0 8px 32px rgba(31, 38, 135, 0.15), inset 0 0 20px rgba(255, 255, 255, 0.3)' }}
        >
          <button onClick={onToggleSidebar} className={ROUND_BUTTON} aria-label={t('search:ui.searchPage.openMenu', 'Open menu')}>
            <Bars3Icon className="w-6 h-6 text-neutral-800"/>
          </button>
          {children}
          <button onClick={onOpenFilters} className={ROUND_BUTTON} aria-label={t('search:ui.searchPage.openFilters', 'Open filters')}>
            <AdjustmentsHorizontalIcon className="w-6 h-6 text-neutral-800"/>
          </button>
          {isAuthenticated && currentUser && (
            <button onClick={() => navigate(paths.account())} className={`${ROUND_BUTTON} mr-0.5`} aria-label={t('search:ui.searchPage.myAccount', 'My account')}>
              <div className="w-8 h-8 rounded-full overflow-hidden">
                {currentUser.avatarUrl ? (
                  <img src={optimizeImageUrl(currentUser.avatarUrl, { width: 64 }) || currentUser.avatarUrl} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" aria-hidden="true" />
                ) : (
                  <DefaultAvatar gender={currentUser.gender} seed={currentUser.id || currentUser.name} avatarOptions={currentUser.avatarOptions} />
                )}
              </div>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default FloatingSearchBar;
