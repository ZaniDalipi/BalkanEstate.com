import React from 'react';
import { useTranslation } from 'react-i18next';
import type { AppView, User } from '@/src/shared/types/models';
import LanguageSwitcher from '@/src/shared/components/layout/LanguageSwitcher';
import UserAvatar from '@/src/shared/components/avatar/UserAvatar';
import { SoftIcon } from '@/src/shared/illustrations';
import { NavImage } from './NavImage';
import { preloadHandlers } from './navPreload';

interface Props {
  activeView: AppView;
  currentUser: User | null;
  isAuthenticated: boolean;
  onTips: () => void;
  onAccount: () => void;
  onLogout: () => void;
  onLogin: () => void;
}

/** Tips, the language, and the account with logout (signed in) or login. */
export const SidebarFooter: React.FC<Props> = ({ activeView, currentUser, isAuthenticated, onTips, onAccount, onLogout, onLogin }) => {
  const { t } = useTranslation(['nav', 'common', 'auth']);
  return (
    <div className="p-1.5 border-t border-neutral-200 flex-shrink-0 space-y-0.5">
        {/* Tips: every easy-to-miss action, listed */}
        <button
            onClick={onTips}
            className="flex items-center gap-2.5 px-3 py-3 landscape:py-1.5 rounded-lg font-semibold transition-colors w-full text-left min-h-[44px] landscape:min-h-[36px] text-neutral-700 hover:bg-neutral-100 md:justify-center group-hover:md:justify-start"
            aria-label={t('common:hints.ui.menuLabel', 'Tips: things you can do')}
        >
            <div className="w-5 h-5 flex-shrink-0" aria-hidden="true"><SoftIcon name="lightbulb" className="nav-dock-icon w-6 h-6 max-w-none -m-0.5" /></div>
            <span className="dock-label md:hidden group-hover:md:inline whitespace-nowrap text-sm">{t('common:hints.ui.title', 'Tips')}</span>
        </button>
        {/* Language Switcher */}
        <LanguageSwitcher variant="sidebar" />

        {isAuthenticated && currentUser ? (
            <div className="space-y-0.5">
                 <button
                    onClick={onAccount}
                    {...preloadHandlers('account')}
                    className={`flex items-center gap-2.5 px-3 py-3 landscape:py-1.5 rounded-lg font-semibold transition-colors w-full text-left min-h-[44px] landscape:min-h-[36px] md:justify-center group-hover:md:justify-start ${
                        activeView === 'account'
                        ? 'bg-primary-light text-primary-dark'
                        : 'text-neutral-700 hover:bg-neutral-100'
                    }`}
                    aria-label={t('nav:goToAccount', 'Go to my account')}
                    aria-current={activeView === 'account' ? 'page' : undefined}
                >
                    {currentUser.avatarUrl ? (
                        <div className="w-5 h-5 flex-shrink-0 rounded-full overflow-hidden bg-neutral-100">
                        <UserAvatar src={currentUser.avatarUrl} alt={t('nav:userAvatar', 'User avatar')} gender={currentUser.gender} seed={currentUser.id || currentUser.name} avatarOptions={currentUser.avatarOptions} className="w-full h-full object-cover" />
                        </div>
                    ) : (
                        // No photo of their own yet: the branded account icon
                        <div className="w-5 h-5 flex-shrink-0" aria-hidden="true"><NavImage name="account" /></div>
                    )}
                    <span className="dock-label md:hidden group-hover:md:inline whitespace-nowrap text-sm">{t('nav:myAccount')}</span>
                </button>
                <button
                    onClick={onLogout}
                    className="flex items-center gap-2.5 px-3 py-3 landscape:py-1.5 rounded-lg font-semibold transition-colors w-full text-left min-h-[44px] landscape:min-h-[36px] text-red-600 hover:bg-red-50 md:justify-center group-hover:md:justify-start"
                    aria-label={t('auth:logoutAccount', 'Log out of your account')}
                >
                    <div className="w-5 h-5 flex-shrink-0" aria-hidden="true"><NavImage name="logout" /></div>
                    <span className="dock-label md:hidden group-hover:md:inline whitespace-nowrap text-sm">{t('auth:buttons.logout')}</span>
                </button>
            </div>
        ) : (
             <button
                onClick={onLogin}
                className="flex items-center gap-2.5 px-3 py-3 landscape:py-1.5 rounded-lg font-semibold transition-colors w-full text-left min-h-[44px] landscape:min-h-[36px] text-neutral-700 hover:bg-neutral-100 md:justify-center group-hover:md:justify-start"
                aria-label={t('nav:loginOrRegister', 'Login or register an account')}
             >
                <div className="w-5 h-5 flex-shrink-0" aria-hidden="true"><NavImage name="account" /></div>
                <span className="dock-label md:hidden group-hover:md:inline whitespace-nowrap text-sm">{t('nav:loginRegister')}</span>
            </button>
        )}
    </div>
  );
};
