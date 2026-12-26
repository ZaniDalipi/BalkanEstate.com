import React from 'react';
import { useTranslation } from 'react-i18next';
import { Search, X } from 'lucide-react';
import { useSearchBox } from '@/src/shared/hooks/useSearchBox';
import { LISTING_FIELD } from './fieldStyle';

/** Searches all the agency's listings, a moment after typing stops. */
const ListingSearchField: React.FC<{ q: string; onSearch: (q: string) => void }> = ({ q, onSearch }) => {
  const { t } = useTranslation('agents');
  const box = useSearchBox(q, onSearch);

  return (
    <form role="search" className="relative" onSubmit={(event) => { event.preventDefault(); box.submit(); }}>
      <Search aria-hidden="true" className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
      <input
        type="search"
        enterKeyHint="search"
        value={box.text}
        maxLength={200}
        onChange={(event) => box.type(event.target.value)}
        onKeyDown={(event) => { if (event.key === 'Escape') box.submit(''); }}
        placeholder={t('profilePage.listingsTab.searchPlaceholder', 'Search by title, city, address or ID')}
        aria-label={t('profilePage.listingsTab.searchPlaceholder', 'Search by title, city, address or ID')}
        className={`${LISTING_FIELD} pl-11 pr-11 [&::-webkit-search-cancel-button]:appearance-none`}
      />
      {box.text !== '' && (
        <button
          type="button"
          onClick={() => box.submit('')}
          aria-label={t('profilePage.listingsTab.clearSearch', 'Clear search')}
          className="absolute right-0 top-0 w-11 h-11 flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-600"
        >
          <X aria-hidden="true" className="w-4 h-4" />
        </button>
      )}
    </form>
  );
};

export default ListingSearchField;
