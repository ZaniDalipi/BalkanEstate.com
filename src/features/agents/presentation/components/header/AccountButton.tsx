import React from 'react';
import { useTranslation } from 'react-i18next';
import { User } from 'lucide-react';
import { useAppContext } from '@/src/app/providers/AppContext';
import { optimizeImageUrl } from '@/src/infrastructure/media/mediaConfig';
import DefaultAvatar from '@/src/shared/components/avatar/DefaultAvatar';

/** "My account" with the user's avatar, or "Log in / Register" for a visitor. */
const AccountButton: React.FC<{ onClick: () => void }> = ({ onClick }) => {
  const { t } = useTranslation(['nav']);
  const { isAuthenticated, currentUser } = useAppContext().state;
  if (isAuthenticated && currentUser) {
    return (
      <button
          onClick={onClick}
          className="flex items-center gap-1.5 px-2 sm:px-3 py-1.5 text-white/80 hover:text-white bg-white/[0.06] hover:bg-white/[0.12] rounded-xl transition-all border border-white/[0.08]"
          aria-label={t('nav:myAccount')}
      >
          <div className="w-6 h-6 rounded-full overflow-hidden flex-shrink-0">
              {currentUser.avatarUrl ? (
                  <img src={optimizeImageUrl(currentUser.avatarUrl, { width: 64 }) || currentUser.avatarUrl} alt="" className="w-full h-full object-cover" aria-hidden="true" />
              ) : (
                  <DefaultAvatar gender={currentUser.gender} seed={currentUser.id || currentUser.name} avatarOptions={currentUser.avatarOptions} />
              )}
          </div>
          <span className="hidden lg:inline text-xs font-medium">{t('nav:myAccount')}</span>
      </button>
    );
  }
  return (
    <button
        onClick={onClick}
        className="flex items-center gap-1.5 px-2 sm:px-3 py-1.5 text-white/80 hover:text-white bg-white/[0.06] hover:bg-white/[0.12] rounded-xl transition-all border border-white/[0.08]"
        aria-label={t('nav:loginRegister')}
    >
        <User className="w-4 h-4" aria-hidden="true" />
        <span className="hidden lg:inline text-xs font-medium">{t('nav:loginRegister')}</span>
    </button>
  );
};

export default AccountButton;
