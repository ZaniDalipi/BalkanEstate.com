import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import { teamCodeCounts } from '../../../../domain/agencyTeam';
import type { SubscriptionManagementModel } from '../../hooks/useSubscriptionManagement';

/** Agent invitation codes used and left. */
const TeamCodesHeader: React.FC<{ m: SubscriptionManagementModel }> = ({ m }) => {
  const { t } = useTranslation('subscription');
  const { agencyTeamData } = m;
  const { total: totalCoupons, used: usedCoupons, remaining: remainingCoupons } = teamCodeCounts(agencyTeamData);
  return (
    <>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <SoftIcon name="users" className="w-9 h-9 flex-shrink-0" />
          <div>
            <p className="font-semibold text-neutral-800">{t('management.teamMembers', 'Team Members')}</p>
            <p className="text-sm text-neutral-500">
              {t('management.codesUsed', { used: usedCoupons, total: totalCoupons, defaultValue: '{{used}} of {{total}} codes used' })}
            </p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-2xl font-bold text-neutral-800">
            {remainingCoupons}
          </p>
          <p className="text-xs text-neutral-500">{t('management.codesRemaining', 'codes remaining')}</p>
        </div>
      </div>
      <div className="mt-3 w-full bg-neutral-100 rounded-full h-2 overflow-hidden">
        <div
          className="bg-purple-500 h-full rounded-full transition-all duration-500"
          style={{ width: `${totalCoupons > 0 ? Math.min(100, (usedCoupons / totalCoupons) * 100) : 0}%` }}
        />
      </div>
    </>
  );
};

export default TeamCodesHeader;
