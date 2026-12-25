import React from 'react';
import { useTranslation } from 'react-i18next';
import { XCircleIcon, SearchPlusIcon } from '@/src/shared/icons';
import { GLASS_PANEL_STYLE } from './glassPanelStyle';
import type { MapFilterControlsProps } from './mapFilterControlsProps';

type Props = Pick<MapFilterControlsProps, 'onDrawComplete' | 'isAuthenticated' | 'onSaveSearch' | 'isSaving'>;

/** Save (signed in) and clear for a drawn area, on phones. */
export const MobileDrawnAreaActions: React.FC<Props> = ({ onDrawComplete, isAuthenticated, onSaveSearch, isSaving }) => {
  const { t } = useTranslation(['search']);
  return (
    <div
      className="flex items-center gap-2 p-2 rounded-2xl shadow-lg border border-white/40 animate-fade-in"
      style={GLASS_PANEL_STYLE}
    >
      {isAuthenticated && (
        <button
          onClick={onSaveSearch}
          disabled={isSaving}
          className="flex items-center gap-2 px-4 py-2.5 bg-primary text-white rounded-xl disabled:opacity-50 transition-all active:scale-[0.98] shadow-md"
          title={isSaving ? t('search:map.saving') : t('search:map.saveArea')}
        >
          <SearchPlusIcon className="w-4 h-4" />
          <span className="text-[13px] font-semibold">{t('search:map.save', 'Save')}</span>
        </button>
      )}
      <button
        onClick={() => onDrawComplete(null)}
        className="flex items-center gap-2 px-4 py-2.5 bg-red-500 text-white rounded-xl transition-all active:scale-[0.98] shadow-md"
        title={t('search:map.clearArea')}
      >
        <XCircleIcon className="w-4 h-4" />
        <span className="text-[13px] font-semibold">{t('search:map.clear', 'Clear')}</span>
      </button>
    </div>
  );
};
