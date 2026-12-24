import React, { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SearchIcon, SpinnerIcon, XMarkIcon } from '@/src/shared/icons';
import type { Property } from '@/src/shared/types/models';
import type { Coordinates } from '@/shared/geo';
import { useUniversalSearch } from './useUniversalSearch';
import { useSearchBoxState } from './useSearchBoxState';
import SuggestionList from './SuggestionList';
import { forgetSearch } from '../../../data/recentSearches';
import type { Suggestion } from '../../../domain/suggestion';

/**
 * The omnibox.
 *
 * One text field that answers with places, listings and the search itself,
 * behaving the way people have been trained by twenty years of Google to
 * expect: results while you type, the matched text in bold, ↑/↓ to walk the
 * list across group boundaries, Enter to take the highlighted row or — when
 * nothing is highlighted — to just run what was typed, and Escape to get out.
 *
 * Nothing here decides what a selection *means*. The parent gets the picked
 * suggestion and applies it: fly the map, open a listing, run a search. That
 * keeps one component usable from the search page, the hero and the mobile
 * filter sheet, which is the point — a Google-style box that behaves
 * differently on three screens is three boxes.
 */

interface UniversalSearchBoxProps {
  value: string;
  onValueChange: (value: string) => void;
  /** A suggestion was picked, by click or by Enter on a highlighted row. */
  onSelect: (suggestion: Suggestion) => void;
  /** Enter pressed with nothing highlighted — run the text as typed. */
  onSubmit?: (query: string) => void;
  properties?: readonly Property[];
  country?: string;
  near?: Coordinates | null;
  placeholder?: string;
  variant?: 'default' | 'bare' | 'hero';
  autoFocus?: boolean;
  className?: string;
  inputClassName?: string;
  /** Ask Google Places, then the geocoder, for what the gazetteer lacks. */
  useRemoteSources?: boolean;
  'aria-label'?: string;
}

const INPUT_STYLES: Record<NonNullable<UniversalSearchBoxProps['variant']>, string> = {
  default:
    'block w-full bg-white border border-neutral-300 rounded-xl text-neutral-900 text-sm px-3 py-2 pl-9 pr-9 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all placeholder:text-neutral-400',
  bare:
    'block w-full text-base bg-transparent border-none text-neutral-900 px-9 py-1 focus:outline-none focus:ring-0 placeholder:text-neutral-400',
  hero:
    'block w-full bg-white/90 backdrop-blur-sm border border-white/60 rounded-full text-neutral-900 text-base px-5 py-3 pl-11 pr-10 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/40 shadow-lg transition-all placeholder:text-neutral-500',
};

const UniversalSearchBox: React.FC<UniversalSearchBoxProps> = ({
  value, onValueChange, onSelect, onSubmit, properties, country, near, placeholder,
  variant = 'default', autoFocus = false, className = '', inputClassName = '', useRemoteSources = true,
  'aria-label': ariaLabel,
}) => {
  const { t } = useTranslation(['search']);
  const listboxId = useId();
  // The engine runs only while the list is open.
  const [isOpen, setIsOpen] = useState(false);
  const { groups, suggestions, isSearching, refreshRecents, resolvePlace } = useUniversalSearch({
    query: value, properties, country, near, enabled: isOpen, useRemoteSources,
  });
  const box = useSearchBoxState({ setIsOpen, value, onValueChange, onSelect, onSubmit, suggestions, refreshRecents, resolvePlace });

  const dropdownVisible = isOpen && suggestions.length > 0;
  const iconSize = variant === 'bare' ? 'h-5 w-5' : 'h-4 w-4';
  const iconInset = variant === 'hero' ? 'pl-4' : variant === 'bare' ? 'pl-2' : 'pl-3';

  return (
    <div className={`relative ${className}`} ref={box.wrapperRef}>
      <div className={`pointer-events-none absolute inset-y-0 left-0 flex items-center ${iconInset}`}>
        <SearchIcon className={`${iconSize} text-neutral-400`} />
      </div>
      <input
        ref={box.inputRef}
        type="text"
        name="query"
        role="combobox"
        aria-expanded={dropdownVisible}
        aria-controls={listboxId}
        aria-autocomplete="list"
        aria-activedescendant={box.activeIndex >= 0 ? `${listboxId}-option-${box.activeIndex}` : undefined}
        aria-label={ariaLabel ?? t('search:searchLocation')}
        autoComplete="off"
        autoFocus={autoFocus}
        placeholder={placeholder ?? t('search:searchPlaceholder')}
        value={value}
        onChange={(event) => {
          onValueChange(event.target.value);
          box.open();
        }}
        onFocus={box.open}
        onKeyDown={box.handleKeyDown}
        className={`${INPUT_STYLES[variant]} ${inputClassName}`}
      />
      <div className="absolute inset-y-0 right-0 flex items-center pr-2">
        {isSearching || box.isResolving ? (
          <SpinnerIcon className={`${iconSize} text-primary`} />
        ) : value ? (
          <button type="button" onClick={box.clear} className="text-neutral-400 hover:text-neutral-800 transition-colors" aria-label={t('search:filters.clearAll')}>
            <XMarkIcon className={iconSize} />
          </button>
        ) : null}
      </div>
      {box.selectError && <p role="alert" className="mt-1 text-xs text-red-600">{box.selectError}</p>}
      {dropdownVisible && (
        <SuggestionList
          id={listboxId}
          groups={groups}
          query={value}
          activeIndex={box.activeIndex}
          onHover={box.setActiveIndex}
          onChoose={(suggestion) => { void box.choose(suggestion); }}
          onRemoveRecent={(text) => { forgetSearch(text); refreshRecents(); }}
        />
      )}
    </div>
  );
};

export default UniversalSearchBox;
