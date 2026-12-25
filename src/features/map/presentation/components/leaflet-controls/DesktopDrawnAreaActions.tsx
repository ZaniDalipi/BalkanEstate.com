import React from 'react';
import { useTranslation } from 'react-i18next';
import { XCircleIcon, SearchPlusIcon } from '@/src/shared/icons';
import { GLASS_PANEL_STYLE } from './glassPanelStyle';
import type { MapFilterControlsProps } from './mapFilterControlsProps';

type Props = Pick<MapFilterControlsProps, 'onDrawComplete' | 'isAuthenticated' | 'onSaveSearch' | 'isSaving'>;

/** Save (signed in) and clear for a drawn area. */
export const DesktopDrawnAreaActions: React.FC<Props> = ({ onDrawComplete, isAuthenticated, onSaveSearch, isSaving }) => {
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
          className="flex items-center gap-2 px-4 py-2 bg-primary text-white text-xs font-semibold rounded-xl shadow-md hover:shadow-lg transition-all active:scale-[0.98] disabled:opacity-50"
        >
          <SearchPlusIcon className="w-4 h-4" />
          <span className="hidden sm:inline">{isSaving ? t('search:map.saving') : t('search:map.saveArea')}</span>
          <span className="sm:hidden">{t('search:ui.mapFilterControls.save', 'Save')}</span>
        </button>
      )}
      <button
        onClick={() => onDrawComplete(null)}
        className="flex items-center gap-2 px-4 py-2 bg-red-500 text-white text-xs font-semibold rounded-xl shadow-md hover:shadow-lg transition-all active:scale-[0.98]"
      >
        <XCircleIcon className="w-4 h-4" />
        <span className="hidden sm:inline">{t('search:map.clearArea')}</span>
        <span className="sm:hidden">{t('search:ui.mapFilterControls.clear', 'Clear')}</span>
      </button>
    </div>
  );
};
