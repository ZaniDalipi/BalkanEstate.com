import React from 'react';
import { useTranslation } from 'react-i18next';
import { optimizeImageUrl } from '@/src/infrastructure/media/mediaConfig';
import DefaultAvatar from '@/src/shared/components/avatar/DefaultAvatar';
import type { User } from '@/src/shared/types/models';
import { SoftIcon } from '@/src/shared/illustrations';
import type { Role } from '../../domain/accountUser';
import { openAgencyPage } from '../openAgencyPage';

const ROLE_LABEL: Partial<Record<Role, string>> = {
  agent: 'account:roles.agent', private_seller: 'account:roles.privateSeller', buyer: 'account:roles.buyer',
};

/** Who is signed in: picture, name, role, and an agent's agency and verified badge. */
const SidebarProfile: React.FC<{ user: User }> = ({ user }) => {
  const { t } = useTranslation(['account']);
  const roleKey = ROLE_LABEL[user.role];
  const isAgent = user.role === 'agent';
  const inAgency = !!user.agencyName && user.agencyName !== 'Independent Agent';

  return (
    <div className="flex flex-col items-center text-center pb-4 mb-4 border-b border-white/30">
      <div className="w-20 h-20 sm:w-24 sm:h-24 mb-3 flex-shrink-0">
        {user.avatarUrl ? (
          <div className="relative w-full h-full">
            <div className="absolute inset-1 rounded-full bg-gradient-to-b from-neutral-300/50 to-neutral-400/30 blur-lg translate-y-1 scale-95" />
            <div className="relative w-full h-full rounded-full overflow-hidden border-[3px] border-white/70 shadow-[0_4px_16px_rgba(0,0,0,0.15)]">
              <img src={optimizeImageUrl(user.avatarUrl, { width: 320 }) || user.avatarUrl} alt="avatar" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
              <div className="absolute inset-0 rounded-full bg-gradient-to-br from-white/25 via-transparent to-transparent pointer-events-none" />
            </div>
          </div>
        ) : (
          <DefaultAvatar gender={user.gender} seed={user.id || user.name} avatarOptions={user.avatarOptions} show3d />
        )}
      </div>
      <h2 className="font-bold text-lg sm:text-xl text-neutral-800">{user.name}</h2>
      <p className="text-sm text-neutral-500 capitalize mb-2">{roleKey ? t(roleKey) : ''}</p>

      {isAgent && (inAgency ? (
        <button
          type="button"
          onClick={() => void openAgencyPage(user.agencyId)}
          className="flex items-center gap-2 mt-2 px-3 py-1.5 bg-primary/10 backdrop-blur-sm rounded-xl border border-primary/20 hover:bg-primary/20 transition-all cursor-pointer"
          title={t('account:ui.myAccountPage.viewAgencyDetails', 'View agency details')}
        >
          <SoftIcon name="building" className="w-5 h-5" />
          <span className="text-xs font-semibold text-primary">{user.agencyName}</span>
        </button>
      ) : (
        <div className="flex items-center gap-2 mt-2 px-3 py-1.5 bg-white/30 backdrop-blur-sm rounded-xl border border-white/40">
          <SoftIcon name="building" className="w-5 h-5" />
          <span className="text-xs font-semibold text-gray-600">{t('account:agent.independentAgent', 'Independent Agent')}</span>
        </div>
      ))}
      {isAgent && user.licenseVerified && (
        <div className="flex items-center gap-1 mt-2 px-3 py-1 bg-green-50/60 backdrop-blur-sm rounded-xl border border-green-200/50">
          <span className="text-xs font-semibold text-green-700">✓ {t('account:agent.verifiedAgent')}</span>
        </div>
      )}
    </div>
  );
};

export default SidebarProfile;
