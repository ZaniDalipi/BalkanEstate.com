import React from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronUpIcon, ChevronDownIcon } from '@/src/shared/icons';

interface Props {
  name: string;
  isRental: boolean;
  rename: { isRenaming: boolean; newName: string; setNewName: (name: string) => void };
  newCount: number;
  /** Undefined when counting failed. */
  count: number | undefined;
  isCounting: boolean;
  isOpen: boolean;
}

/** The accordion's title row: name (or the rename field), buy/rent tag, new and total counts. */
const SearchSummary: React.FC<Props> = ({ name, isRental, rename, newCount, count, isCounting, isOpen }) => {
  const { t } = useTranslation(['saved']);
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
      {rename.isRenaming ? (
        <input
          type="text"
          value={rename.newName}
          onChange={(e) => rename.setNewName(e.target.value)}
          onClick={(e) => e.stopPropagation()}
          className="flex-1 px-3 py-2 border border-primary rounded-lg focus:outline-none focus:ring-2 focus:ring-primary text-lg font-bold"
          placeholder={t('accordion.namePlaceholder')}
        />
      ) : (
        <div className="flex items-center gap-2 min-w-0">
          <h3 className="text-lg font-bold text-neutral-800 truncate text-left">{name}</h3>
          <span className={`flex-shrink-0 text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${
            isRental ? 'bg-violet-100 text-violet-700' : 'bg-emerald-100 text-emerald-700'
          }`}>
            {isRental ? t('accordion.rent', 'RENT') : t('accordion.buy', 'BUY')}
          </span>
        </div>
      )}

      {/* Badges: always one row */}
      <div className="flex items-center gap-2 flex-shrink-0">
        {newCount > 0 && (
          <div className="bg-red-500 text-white rounded-full px-2.5 py-1 sm:px-3 sm:py-1.5">
            <span className="text-xs sm:text-sm font-bold whitespace-nowrap">{newCount} {t('accordion.new')}</span>
          </div>
        )}
        <div className="flex items-center bg-indigo-600 text-white rounded-full transition-colors hover:bg-indigo-700">
          <span className="text-xs sm:text-sm font-bold px-2.5 py-1 sm:px-3 sm:py-1.5 text-center min-w-[1.75rem] sm:min-w-[2rem]">
            {isCounting
              ? <span data-testid="count-loading" className="inline-block h-3 w-4 rounded bg-gradient-to-r from-indigo-400 via-indigo-200 to-indigo-400 bg-[length:200%_100%] align-middle animate-shimmer motion-reduce:animate-none" />
              : count ?? '–'}
          </span>
          <div className="border-l border-indigo-400 p-1 sm:p-1.5">
            {isOpen ? <ChevronUpIcon className="w-4 h-4 sm:w-5 sm:h-5" /> : <ChevronDownIcon className="w-4 h-4 sm:w-5 sm:h-5" />}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SearchSummary;
