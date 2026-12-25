import React from 'react';
import { useTranslation } from 'react-i18next';
import { CheckCircleIcon, XCircleIcon } from '@/src/shared/icons';
import { SoftIcon } from '@/src/shared/illustrations';
import UserAvatar from '@/src/shared/components/avatar/UserAvatar';
import type { PendingLicenseAgent } from '../../../data/licenseAdminApi';

interface Props {
  agent: PendingLicenseAgent;
  isProcessing: boolean;
  handleApprove: (userId: string) => void;
  handleReject: (userId: string) => void;
}

/** One agent waiting for licence review: who, the licence, approve and reject. */
const PendingLicenseRow: React.FC<Props> = ({ agent, isProcessing, handleApprove, handleReject }) => {
  const { t } = useTranslation(['admin']);
  const user = typeof agent.userId === 'object' ? agent.userId : null;
  const userId = user?._id || String(agent.userId);
  return (
    <div
      className={`bg-white border border-gray-200 rounded-xl p-4 transition-all ${
        isProcessing ? 'opacity-50 pointer-events-none' : 'hover:shadow-md'
      }`}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-full overflow-hidden flex-shrink-0 bg-blue-50">
            <UserAvatar
              src={user?.avatarUrl}
              alt={user?.name || ''}
              gender={user?.gender}
              seed={userId || user?.name}
              avatarOptions={user?.avatarOptions}
              width={80}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="min-w-0">
            <p className="font-semibold text-gray-900 truncate">{user?.name || t('admin:ui.pendingLicenses.unknown', 'Unknown')}</p>
            <p className="text-xs text-gray-500 truncate">{user?.email || ''}</p>
            {user?.country && (
              <p className="text-xs text-gray-400">{user.city ? `${user.city}, ` : ''}{user.country}</p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          <button
            onClick={() => handleApprove(userId)}
            disabled={isProcessing}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-green-600 hover:bg-green-700 rounded-lg transition-colors disabled:opacity-50"
          >
            <CheckCircleIcon className="w-3.5 h-3.5" />
            {t('pendingLicenses.approve', 'Approve')}
          </button>
          <button
            onClick={() => handleReject(userId)}
            disabled={isProcessing}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors disabled:opacity-50"
          >
            <XCircleIcon className="w-3.5 h-3.5" />
            {t('pendingLicenses.reject', 'Reject')}
          </button>
        </div>
      </div>

      <div className="mt-3 flex items-center gap-4 text-xs">
        <div className="flex items-center gap-1.5">
          <span className="text-gray-400 font-medium">{t('pendingLicenses.license', 'License')}:</span>
          <span className="font-mono text-gray-700 bg-gray-50 px-2 py-0.5 rounded">{agent.licenseNumber}</span>
        </div>
        {agent.licenseCountry && (
          <div className="flex items-center gap-1.5">
            <span className="text-gray-400 font-medium">{t('pendingLicenses.country', 'Country')}:</span>
            <span className="text-gray-700">{agent.licenseCountry}</span>
          </div>
        )}
        <div className="flex items-center gap-1.5 text-amber-600">
          <SoftIcon name="clock" className="w-4 h-4 flex-shrink-0" />
          <span>{t('pendingLicenses.pending', 'Pending')}</span>
        </div>
      </div>
    </div>
  );
};

export default PendingLicenseRow;
