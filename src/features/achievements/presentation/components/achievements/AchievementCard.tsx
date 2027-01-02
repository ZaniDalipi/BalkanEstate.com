import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import { PencilIcon, TrashIcon } from '@/src/shared/icons';
import type { Achievement } from '../../../domain/achievement';
import { AchievementMedal } from './AchievementMedal';
import { externalHref } from '@/src/shared/utils/externalUrl';

interface Props {
  achievement: Achievement;
  isOwner: boolean;
  onEdit?: (achievement: Achievement) => void;
  onDelete?: (id: string) => void;
  isDeleting: boolean;
}

/** A medal with its description and document link; edit and delete for the owner on hover. */
export const AchievementCard: React.FC<Props> = ({ achievement, isOwner, onEdit, onDelete, isDeleting }) => {
  const { t } = useTranslation(['common', 'agents', 'agencies']);
  return (
    <div className="flex flex-col items-center gap-2 group">
      {/* Badge circle */}
      <AchievementMedal achievement={achievement} />

      {/* Below badge: description + doc link */}
      {(achievement.description || achievement.documentUrl) && (
        <div className="text-center space-y-1">
          {achievement.description && (
            <p className="text-[11px] text-neutral-500 line-clamp-2 leading-snug">
              {achievement.description}
            </p>
          )}
          {achievement.documentUrl && (
            <a
              href={externalHref(achievement.documentUrl)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[11px] text-blue-600 hover:underline"
            >
              <SoftIcon name="docCheck" className="w-4 h-4" />
              {t('common:achievements.viewDocument')}
            </a>
          )}
        </div>
      )}

      {/* Owner actions (appear below badge on hover) */}
      {isOwner && (onEdit || onDelete) && (
        <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
          {onEdit && (
            <button
              type="button"
              onClick={() => onEdit(achievement)}
              className="p-1.5 bg-white/80 backdrop-blur-sm text-neutral-600 rounded-lg hover:bg-neutral-100 transition-colors border border-neutral-200/60 shadow-sm"
              title={t('common:edit')}
            >
              <PencilIcon className="w-3.5 h-3.5" />
            </button>
          )}
          {onDelete && (
            <button
              type="button"
              onClick={() => onDelete(achievement.id)}
              disabled={isDeleting}
              className="p-1.5 bg-red-50/80 backdrop-blur-sm text-red-600 rounded-lg hover:bg-red-100 transition-colors disabled:opacity-50 border border-red-200/50 shadow-sm"
              title={t('common:delete')}
            >
              {isDeleting ? (
                <div className="w-3.5 h-3.5 border-2 border-red-600 border-t-transparent rounded-full animate-spin" />
              ) : (
                <TrashIcon className="w-3.5 h-3.5" />
              )}
            </button>
          )}
        </div>
      )}
    </div>
  );
};
