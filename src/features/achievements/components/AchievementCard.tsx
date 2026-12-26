import React from 'react';
import { useTranslation } from 'react-i18next';
import { CheckCircleIcon, PencilIcon, TrashIcon } from '@/constants';
import CircleSpinner from '@/src/shared/components/ui/CircleSpinner';
import { SoftIcon } from '@/src/shared/illustrations';
import { documentAddress } from '../api/achievementApi';
import type { Achievement, AchievementOwner } from '../types';
import { TYPE_LOOK } from '../utils/typeLook';

interface Props {
  owner: AchievementOwner;
  achievement: Achievement;
  onEdit?: () => void;
  onDelete?: () => void;
  deleting?: boolean;
}
const ACTION = 'flex h-11 w-11 items-center justify-center rounded-xl border transition-colors disabled:opacity-50';

/** One achievement: its medal, what it is, who gave it, and the certificate to open. */
const AchievementCard: React.FC<Props> = ({ owner, achievement, onEdit, onDelete, deleting = false }) => {
  const { t } = useTranslation(['common']);
  const { icon, ground, ring, accent } = TYPE_LOOK[achievement.type] ?? TYPE_LOOK.award;
  const expired = !!achievement.expiryDate && new Date(achievement.expiryDate) < new Date();
  const address = documentAddress(owner, achievement);
  return (
    <li className="flex min-w-0 flex-col items-center gap-2 rounded-2xl border border-neutral-200 bg-white p-4 text-center animate-fade-in">
      <div className={`relative flex h-24 w-24 flex-shrink-0 flex-col items-center justify-center gap-1 rounded-full border-4 ${expired ? 'opacity-60' : ''}`} style={{ background: ground, borderColor: ring }}>
        <SoftIcon name={icon} className="h-10 w-10" />
        <span className="text-xs font-bold tracking-widest" style={{ color: accent }}>{new Date(achievement.dateReceived).getUTCFullYear()}</span>
        {achievement.isVerified && <span title={t('common:achievements.verified', 'Verified')} className="absolute -right-1 -top-1 flex h-6 w-6 items-center justify-center rounded-full bg-green-600"><CheckCircleIcon className="h-4 w-4 text-white" /></span>}
      </div>
      <div className="w-full min-w-0">
        <p className="break-words text-sm font-bold text-neutral-900">{achievement.title}</p>
        <p className="break-words text-xs text-neutral-600">{achievement.issuingOrganization}</p>
        {expired && <p className="mt-1 text-xs font-semibold text-red-700">{t('common:achievements.expired', 'Expired')}</p>}
        {achievement.description && <p className="mt-1 line-clamp-3 break-words text-xs text-neutral-500">{achievement.description}</p>}
      </div>
      {address && (
        <a href={address} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-primary hover:underline">
          <SoftIcon name="docCheck" className="h-5 w-5" />{t('common:achievements.viewDocument', 'View Document')}
        </a>
      )}
      {(onEdit || onDelete) && (
        <div className="mt-auto flex gap-2">
          {onEdit && <button type="button" onClick={onEdit} disabled={deleting} aria-label={`${t('common:edit', 'Edit')}: ${achievement.title}`} className={`${ACTION} border-neutral-200 text-neutral-600 hover:bg-neutral-100`}><PencilIcon className="h-4 w-4" /></button>}
          {onDelete && (
            <button type="button" onClick={onDelete} disabled={deleting} aria-label={`${t('common:delete', 'Delete')}: ${achievement.title}`} className={`${ACTION} border-red-200 text-red-600 hover:bg-red-50`}>
              {deleting ? <CircleSpinner size="xs" /> : <TrashIcon className="h-4 w-4" />}
            </button>
          )}
        </div>
      )}
    </li>
  );
};

export default AchievementCard;
