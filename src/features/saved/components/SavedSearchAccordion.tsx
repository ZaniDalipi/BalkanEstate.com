import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SavedSearch } from '@/types';
import { ChevronUpIcon, ChevronDownIcon, TrashIcon, PencilIcon, CheckCircleIcon, XMarkIcon } from '@/constants';
import { useAppContext } from '@/context/AppContext';
import * as api from '../api';
import { useConfirmation } from '@/src/shared/hooks/useConfirmation';
import { useNotification } from '@/src/shared/hooks/useNotification';
import type { SavedSearchCounts } from '../api';
import { useScrollToOnce } from '../hooks/useLinkedSavedSearch';
import SavedSearchAlerts from './SavedSearchAlerts';
import SavedSearchResults from './SavedSearchResults';

interface SavedSearchAccordionProps {
  search: SavedSearch;
  /** Undefined while they are counted, or when that failed. */
  counts: SavedSearchCounts | undefined;
  isCounting: boolean;
  /** A link opened the page for this search: start open and in view. */
  isLinked?: boolean;
}

const SavedSearchAccordion: React.FC<SavedSearchAccordionProps> = ({ search, counts, isCounting, isLinked = false }) => {
  const { t } = useTranslation(['saved']);
  const [isOpen, setIsOpen] = useState(isLinked);
  const cardRef = useScrollToOnce<HTMLDivElement>(isLinked);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isRenaming, setIsRenaming] = useState(false);
  const [newName, setNewName] = useState(search.name);
  const [isUpdating, setIsUpdating] = useState(false);
  const { dispatch } = useAppContext();
  const { confirm } = useConfirmation();
  const { error, warning } = useNotification();

  const newPropertyCount = counts?.fresh ?? 0;
  const isRentalSearch = search.filters?.listingType === 'rent';

  const handleToggle = () => {
    if (!isOpen) window.scrollTo({ top: 0, behavior: 'smooth' });
    setIsOpen(!isOpen);
  };

  const handleDelete = async (e: React.MouseEvent) => {
    e.stopPropagation(); // Prevent accordion from toggling

    const confirmed = await confirm({
      title: t('accordion.deleteTitle', 'Delete Saved Search'),
      message: t('accordion.confirmDelete', { name: search.name }),
      confirmLabel: t('accordion.deleteButton', 'Delete'),
      cancelLabel: t('accordion.cancelButton', 'Cancel'),
      type: 'danger',
    });

    if (!confirmed) {
      return;
    }

    setIsDeleting(true);
    try {
      await api.deleteSavedSearch(search.id);
      dispatch({ type: 'REMOVE_SAVED_SEARCH', payload: search.id });
    } catch (err) {
      // Error removed
      await error(t('accordion.errorTitle', 'Error'), t('accordion.deleteFailed'));
    } finally {
      setIsDeleting(false);
    }
  };

  const handleStartRename = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsRenaming(true);
    setNewName(search.name);
  };

  const handleCancelRename = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsRenaming(false);
    setNewName(search.name);
  };

  const handleSaveRename = async (e: React.MouseEvent) => {
    e.stopPropagation();

    if (!newName.trim()) {
      await warning(t('accordion.warningTitle', 'Warning'), t('accordion.enterName'));
      return;
    }

    setIsUpdating(true);
    try {
      await api.updateSavedSearch(search.id, newName);
      dispatch({ type: 'UPDATE_SAVED_SEARCH', payload: { ...search, name: newName } });
      setIsRenaming(false);
    } catch (err) {
      // Error removed
      await error(t('accordion.errorTitle', 'Error'), t('accordion.renameFailed'));
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <div ref={cardRef} className="scroll-mt-20 bg-white rounded-xl shadow-md border border-neutral-200 overflow-hidden">
      {/* Header - Mobile Responsive */}
      <div className="w-full p-4">
        <div className="flex items-start sm:items-center gap-3">
          {/* Main clickable area */}
          <button
            onClick={handleToggle}
            aria-expanded={isOpen}
            className="flex-1 min-w-0"
          >
            {/* Mobile: Stack layout, Desktop: Row layout */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              {/* Name */}
              {isRenaming ? (
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  onClick={(e) => e.stopPropagation()}
                  className="flex-1 px-3 py-2 border border-primary rounded-lg focus:outline-none focus:ring-2 focus:ring-primary text-lg font-bold"
                  placeholder={t('accordion.namePlaceholder')}
                />
              ) : (
                <div className="flex items-center gap-2 min-w-0">
                  <h3 className="text-lg font-bold text-neutral-800 truncate text-left">{search.name}</h3>
                  <span className={`flex-shrink-0 text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${
                    isRentalSearch
                      ? 'bg-violet-100 text-violet-700'
                      : 'bg-emerald-100 text-emerald-700'
                  }`}>
                    {isRentalSearch ? t('accordion.rent', 'RENT') : t('accordion.buy', 'BUY')}
                  </span>
                </div>
              )}

              {/* Badges row - always horizontal */}
              <div className="flex items-center gap-2 flex-shrink-0">
                {newPropertyCount > 0 && (
                  <div className="bg-red-500 text-white rounded-full px-2.5 py-1 sm:px-3 sm:py-1.5">
                    <span className="text-xs sm:text-sm font-bold whitespace-nowrap">{newPropertyCount} {t('accordion.new')}</span>
                  </div>
                )}
                <div className="flex items-center bg-indigo-600 text-white rounded-full transition-colors hover:bg-indigo-700">
                  <span className="text-xs sm:text-sm font-bold px-2.5 py-1 sm:px-3 sm:py-1.5 text-center min-w-[1.75rem] sm:min-w-[2rem]">
                    {isCounting
                      ? <span data-testid="count-loading" className="inline-block h-3 w-4 rounded bg-gradient-to-r from-indigo-400 via-indigo-200 to-indigo-400 bg-[length:200%_100%] align-middle animate-shimmer motion-reduce:animate-none" />
                      : counts?.total ?? '–'}
                  </span>
                  <div className="border-l border-indigo-400 p-1 sm:p-1.5">
                    {isOpen ? <ChevronUpIcon className="w-4 h-4 sm:w-5 sm:h-5" /> : <ChevronDownIcon className="w-4 h-4 sm:w-5 sm:h-5" />}
                  </div>
                </div>
              </div>
            </div>
          </button>

          {/* Action buttons */}
          <div className="flex items-center gap-1 sm:gap-2 flex-shrink-0">
          {isRenaming ? (
            <>
              <button
                onClick={handleSaveRename}
                disabled={isUpdating}
                className="p-2 text-green-600 hover:bg-green-50 rounded-full transition-colors disabled:opacity-50"
                title={t('accordion.save')}
              >
                <CheckCircleIcon className="w-5 h-5" />
              </button>
              <button
                onClick={handleCancelRename}
                disabled={isUpdating}
                className="p-2 text-neutral-500 hover:bg-neutral-100 rounded-full transition-colors disabled:opacity-50"
                title={t('accordion.cancel')}
              >
                <XMarkIcon className="w-5 h-5" />
              </button>
            </>
          ) : (
            <>
              <SavedSearchAlerts search={search} />
              <button
                onClick={handleStartRename}
                className="p-2 text-neutral-600 hover:bg-neutral-100 rounded-full transition-colors"
                title={t('accordion.rename')}
              >
                <PencilIcon className="w-5 h-5" />
              </button>
              <button
                onClick={handleDelete}
                disabled={isDeleting}
                className="p-2 text-red-500 hover:bg-red-50 rounded-full transition-colors disabled:opacity-50"
                title={t('accordion.delete')}
              >
                <TrashIcon className="w-5 h-5" />
              </button>
            </>
          )}
          </div>
        </div>
      </div>

      {/* Expanded Content */}
      {isOpen && (
        <div className="p-4 bg-neutral-50/70 border-t border-neutral-200 animate-fade-in">
          <SavedSearchResults search={search} />
        </div>
      )}
    </div>
  );
};

export default SavedSearchAccordion;
