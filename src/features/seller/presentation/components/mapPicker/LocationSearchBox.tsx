/** The place search above the picker: the box, its results and "no results". */
import React from 'react';
import { useTranslation } from 'react-i18next';
import { formatDistanceKm } from '@/shared/geo';
import { SoftIcon } from '@/src/shared/illustrations';
import { MIN_QUERY_LENGTH, type LocationSuggestion } from '../../hooks/useLocationSearch';

interface Props {
    query: string;
    suggestions: LocationSuggestion[];
    isSearching: boolean;
    showResults: boolean;
    onType: (value: string) => void;
    onFocus: () => void;
    onPick: (suggestion: LocationSuggestion) => void;
}

const LocationSearchBox: React.FC<Props> = ({ query, suggestions, isSearching, showResults, onType, onFocus, onPick }) => {
    const { t } = useTranslation(['search']);
    return (
        <div className="relative flex-1">
            <input
                type="text"
                value={query}
                onChange={(e) => onType(e.target.value)}
                onFocus={onFocus}
                onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                        e.preventDefault();
                        if (suggestions.length > 0) onPick(suggestions[0]);
                    }
                }}
                placeholder={t('search:map.searchPlaceholder')}
                className="w-full px-4 py-2.5 pr-10 text-sm border-2 border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary"
                autoComplete="off"
            />
            {isSearching && (
                <div className="absolute right-3 top-1/2 -translate-y-1/2">
                    <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
                </div>
            )}

            {/* Search results dropdown */}
            {showResults && suggestions.length > 0 && (
                <ul className="absolute z-50 w-full mt-1 bg-white border border-neutral-200 rounded-lg shadow-lg max-h-64 overflow-y-auto" role="listbox">
                    {suggestions.map((suggestion) => (
                        <li key={suggestion.id}>
                            <button
                                type="button"
                                onClick={() => onPick(suggestion)}
                                className="w-full text-left px-4 py-3 hover:bg-neutral-100 border-b border-neutral-100 last:border-b-0 transition-colors"
                            >
                                <div className="flex items-start gap-2">
                                    <SoftIcon name="pin" className="w-5 h-5 flex-shrink-0" />
                                    <div className="flex-1 min-w-0">
                                        <p className="text-sm font-medium text-neutral-900 truncate">{suggestion.title}</p>
                                        <p className="text-xs text-neutral-500 mt-0.5 truncate">
                                            {suggestion.subtitle || t('search:map.location')}
                                            {suggestion.distanceKm !== undefined && Number.isFinite(suggestion.distanceKm) && (
                                                <span className="text-neutral-400"> · {formatDistanceKm(suggestion.distanceKm)}km</span>
                                            )}
                                        </p>
                                    </div>
                                </div>
                            </button>
                        </li>
                    ))}
                </ul>
            )}

            {/* Empty state — only once a search has actually run and come back */}
            {showResults && !isSearching && suggestions.length === 0 && query.trim().length >= MIN_QUERY_LENGTH && (
                <div className="absolute z-50 w-full mt-1 bg-white border border-neutral-200 rounded-lg shadow-lg px-4 py-3">
                    <p className="text-sm text-neutral-500">{t('search:map.noSearchResults')}</p>
                </div>
            )}
        </div>
    );
};

export default LocationSearchBox;
