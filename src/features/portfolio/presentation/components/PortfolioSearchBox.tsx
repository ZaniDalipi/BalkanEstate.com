import React from 'react';
import { useTranslation } from 'react-i18next';
import { MagnifyingGlassIcon } from '@/constants';
import { MAX_QUERY } from '../../domain/portfolioQuery';

interface PortfolioSearchBoxProps {
  text: string;
  onType: (text: string) => void;
  /** Searches at once, for what is typed or for `text`. */
  onSubmit: (text?: string) => void;
}

/** Searches these listings only, by anything they say about themselves. */
const PortfolioSearchBox: React.FC<PortfolioSearchBoxProps> = ({ text, onType, onSubmit }) => {
  const { t } = useTranslation('property');

  return (
    <form
      role="search"
      className="relative"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
        // The results are under the phone's keyboard.
        if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
      }}
    >
      <MagnifyingGlassIcon className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
      <input
        type="search"
        enterKeyHint="search"
        autoComplete="off"
        value={text}
        maxLength={MAX_QUERY}
        onChange={(e) => onType(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Escape' && text) {
            e.preventDefault();
            onSubmit('');
          }
        }}
        aria-label={t('property:portfolio.searchLabel', 'Search these properties')}
        placeholder={t('property:portfolio.searchPlaceholder', 'City, type, rooms, price, ID…')}
        // text-base: anything smaller makes iPhones zoom into the page.
        className="h-12 w-full rounded-xl border border-gray-200 bg-white pl-11 pr-12 text-base text-gray-900 transition-colors placeholder:text-gray-400 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30 sm:text-sm [&::-webkit-search-cancel-button]:appearance-none"
      />
      {text && (
        <button
          type="button"
          onClick={() => onSubmit('')}
          aria-label={t('property:portfolio.clearSearch', 'Clear search')}
          className="absolute right-0.5 top-0.5 flex h-11 w-11 items-center justify-center rounded-full text-2xl leading-none text-gray-400 transition-colors hover:text-gray-700"
        >
          <span aria-hidden="true">&times;</span>
        </button>
      )}
    </form>
  );
};

export default PortfolioSearchBox;
