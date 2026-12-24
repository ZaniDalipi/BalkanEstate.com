import React from 'react';
import { useTranslation } from 'react-i18next';
import { TrashIcon, PencilIcon, CheckCircleIcon, XMarkIcon } from '@/src/shared/icons';
import type { useSavedSearchActions } from '../../hooks/useSavedSearchActions';
import AlertSettingsMenu from './AlertSettingsMenu';

interface Props {
  actions: ReturnType<typeof useSavedSearchActions>;
  canUseAlerts: boolean;
}

/** Save/cancel while renaming; otherwise alerts, rename and delete. Clicks never toggle the accordion. */
const SearchActions: React.FC<Props> = ({ actions, canUseAlerts }) => {
  const { t } = useTranslation(['saved']);
  const { rename } = actions;
  const stop = (run: () => unknown) => (e: React.MouseEvent) => { e.stopPropagation(); void run(); };

  if (rename.isRenaming) {
    return (
      <div className="flex items-center gap-1 sm:gap-2 flex-shrink-0">
        <button
          onClick={stop(rename.save)}
          disabled={rename.isUpdating}
          className="p-2 text-green-600 hover:bg-green-50 rounded-full transition-colors disabled:opacity-50"
          title={t('accordion.save')}
        >
          <CheckCircleIcon className="w-5 h-5" />
        </button>
        <button
          onClick={stop(rename.cancel)}
          disabled={rename.isUpdating}
          className="p-2 text-neutral-500 hover:bg-neutral-100 rounded-full transition-colors disabled:opacity-50"
          title={t('accordion.cancel')}
        >
          <XMarkIcon className="w-5 h-5" />
        </button>
      </div>
    );
  }
  return (
    <div className="flex items-center gap-1 sm:gap-2 flex-shrink-0">
      <AlertSettingsMenu canUseAlerts={canUseAlerts} alerts={actions.alerts} />
      <button
        onClick={stop(rename.start)}
        className="p-2 text-neutral-600 hover:bg-neutral-100 rounded-full transition-colors"
        title={t('accordion.rename')}
      >
        <PencilIcon className="w-5 h-5" />
      </button>
      <button
        onClick={stop(actions.remove)}
        disabled={actions.isDeleting}
        className="p-2 text-red-500 hover:bg-red-50 rounded-full transition-colors disabled:opacity-50"
        title={t('accordion.delete')}
      >
        <TrashIcon className="w-5 h-5" />
      </button>
    </div>
  );
};

export default SearchActions;
