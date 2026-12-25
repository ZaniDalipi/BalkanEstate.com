import React from 'react';
import { useTranslation } from 'react-i18next';
import { PlusIcon } from '@/src/shared/icons';

interface Props { isOwner: boolean; showAdd: boolean; onOpenAdd: () => void }

/** No achievements yet: an invitation for the owner, a note for visitors. */
export const AchievementsEmpty: React.FC<Props> = ({ isOwner, showAdd, onOpenAdd }) => {
  const { t } = useTranslation(['common', 'agents', 'agencies']);
  return (
    <div className="relative rounded-2xl p-6 sm:p-10 text-center bg-white/50 backdrop-blur-md border border-white/40 shadow-[0_4px_20px_rgba(0,0,0,0.04)] overflow-hidden">
      <div className="absolute inset-0 bg-amber-50/20 pointer-events-none" />
      <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/60 to-transparent" />

      <div className="relative">
        <p className="text-sm sm:text-base text-neutral-500 max-w-sm mx-auto">
          {isOwner
            ? t('common:achievements.emptyOwner')
            : t('common:achievements.empty')}
        </p>
        {showAdd && (
          <button
            type="button"
            onClick={onOpenAdd}
            className="mt-4 sm:mt-5 inline-flex items-center gap-2 px-5 py-2.5 bg-white/70 backdrop-blur-sm border border-amber-200/60 text-amber-700 rounded-xl hover:bg-amber-50/80 hover:border-amber-300/60 transition-all shadow-sm text-sm font-semibold"
          >
            <PlusIcon className="w-4 h-4 sm:w-5 sm:h-5" />
            {t('common:achievements.addFirst')}
          </button>
        )}
      </div>
    </div>
  );
};
