import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';

/** Title, and the owner's "add entry" toggle. */
const HistoryHeader: React.FC<{ isOwner: boolean; onToggleAdd: () => void }> = ({ isOwner, onToggleAdd }) => {
  const { t } = useTranslation(['rental']);
  return (
    <div className="px-4 sm:px-6 py-4 bg-emerald-50 border-b border-emerald-100">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <SoftIcon name="clock" className="w-7 h-7 flex-shrink-0" />
          <h3 className="text-lg font-bold text-neutral-800">{t('rental:history.title')}</h3>
        </div>
        {isOwner && (
          <button
            onClick={onToggleAdd}
            className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 transition-colors flex items-center gap-1"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            {t('rental:history.addEntry')}
          </button>
        )}
      </div>
    </div>
  );
};

export default HistoryHeader;
