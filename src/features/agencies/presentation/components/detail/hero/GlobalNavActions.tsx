import React from 'react';
import { User } from 'lucide-react';
import { useAppContext } from '@/src/app/providers/AppContext';
import UserAvatar from '@/src/shared/components/avatar/UserAvatar';
import { NotificationCenter } from '@/src/features/notifications';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { useAgencyT } from '../../../hooks/detail/useAgencyT';
import { dialogActions } from '@/src/app/store/dialogsStore';

const GLASS = 'inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-white/10 backdrop-blur-md text-white text-sm font-medium rounded-xl border border-white/20 hover:bg-white/20 transition-all duration-300';

/** The site's own actions on the banner: plans, a new listing, notifications and the account. */
const GlobalNavActions: React.FC = () => {
  const t = useAgencyT();
  const { state } = useAppContext();
  const { currentUser, isAuthenticated } = state;
  const openAuth = (view: 'login' | 'signup') => dialogActions.openAuth(view);
  const onAccount = () => (isAuthenticated ? navigate(paths.account()) : openAuth('login'));
  const onNewListing = () => (isAuthenticated ? navigate(paths.createListing()) : openAuth('signup'));

  return (
    <div className="flex items-center gap-1.5 sm:gap-2">
      <button
        onClick={() => navigate(paths.pricing())}
        className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 bg-primary/80 hover:bg-primary text-white text-sm font-semibold rounded-xl border border-white/20 transition-all duration-300"
      >
        {t('nav:subscribe')}
      </button>
      <button
        onClick={onNewListing}
        className="hidden md:inline-flex items-center gap-1.5 px-3 py-2 bg-secondary/80 hover:bg-secondary text-white text-sm font-semibold rounded-xl border border-white/20 transition-all duration-300"
      >
        + {t('nav:newListing')}
      </button>
      <NotificationCenter />
      {isAuthenticated && currentUser ? (
        <button onClick={onAccount} className={GLASS} aria-label={t('nav:myAccount')}>
          <div className="w-6 h-6 rounded-full overflow-hidden flex-shrink-0">
            <UserAvatar src={currentUser.avatarUrl} gender={currentUser.gender} seed={currentUser.id || currentUser.name} avatarOptions={currentUser.avatarOptions} />
          </div>
          <span className="hidden lg:inline">{t('nav:myAccount')}</span>
        </button>
      ) : (
        <button onClick={onAccount} className={GLASS} aria-label={t('nav:loginRegister')}>
          <User className="w-4 h-4" aria-hidden="true" />
          <span className="hidden lg:inline">{t('nav:loginRegister')}</span>
        </button>
      )}
    </div>
  );
};

export default GlobalNavActions;
