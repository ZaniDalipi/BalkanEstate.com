import React from 'react';
import { useTranslation } from 'react-i18next';
import { PlusIcon } from '@/src/shared/icons';

/** The section title, and Add for an owner who can add. */
export const AchievementsHeader: React.FC<{ showAdd: boolean; onOpenAdd: () => void }> = ({ showAdd, onOpenAdd }) => {
  const { t } = useTranslation(['common', 'agents', 'agencies']);
  return (
    <div className="relative flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4 mb-6 p-4 sm:p-5 rounded-2xl bg-white/60 backdrop-blur-md border border-white/40 shadow-[0_8px_32px_rgba(0,0,0,0.06)] overflow-hidden">
      <div className="absolute inset-0 bg-amber-50/40 pointer-events-none" />
      <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/80 to-transparent" />

      <div className="relative flex items-center gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-neutral-900">
            {t('common:achievements.title')}
          </h2>
          <p className="text-xs sm:text-sm text-neutral-500">
            {t('common:achievements.subtitle')}
          </p>
        </div>
      </div>
      {showAdd && (
        <button
          type="button"
          onClick={onOpenAdd}
          className="relative flex items-center gap-2 px-4 py-2 sm:py-2.5 bg-white/70 backdrop-blur-sm border border-amber-200/60 text-amber-700 rounded-xl hover:bg-amber-50/80 hover:border-amber-300/60 transition-all shadow-sm text-sm font-semibold"
        >
          <PlusIcon className="w-4 h-4 sm:w-5 sm:h-5" />
          <span>{t('common:achievements.add')}</span>
        </button>
      )}
    </div>
  );
};
