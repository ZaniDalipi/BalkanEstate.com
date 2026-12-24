import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { ClockIcon, GlobeAltIcon, HomeIcon, MapPinIcon, SearchIcon, XMarkIcon } from '@/src/shared/icons';
import { splitHighlights } from '@/shared/search';
import type { Suggestion, SuggestionGroup } from '../../../domain/suggestion';

const ICONS: Record<Suggestion['type'], React.FC<{ className?: string }>> = {
  query: SearchIcon,
  place: MapPinIcon,
  property: HomeIcon,
  recent: ClockIcon,
};

/** Places the app holds itself get an icon that says what kind of place it is. */
const iconFor = (suggestion: Suggestion): React.FC<{ className?: string }> => {
  if (suggestion.type === 'place' && suggestion.place?.kind === 'country') return GlobeAltIcon;
  return ICONS[suggestion.type];
};

/** The typed part of a suggestion, in bold — the reason the row is listed. */
const Highlighted: React.FC<{ text: string; query: string }> = ({ text, query }) => {
  const parts = useMemo(() => splitHighlights(text, query), [text, query]);
  return (
    <>
      {parts.map((part, index) =>
        part.match ? (
          <strong key={index} className="font-semibold text-neutral-900">{part.text}</strong>
        ) : (
          <React.Fragment key={index}>{part.text}</React.Fragment>
        )
      )}
    </>
  );
};

/**
 * The grouped dropdown. Rows are picked on `mousedown` rather than `click`:
 * the input's blur would otherwise close the list before the click landed.
 * A recent search can be removed with its own ×.
 */
const SuggestionList: React.FC<{
  id: string;
  groups: SuggestionGroup[];
  query: string;
  activeIndex: number;
  onHover: (index: number) => void;
  onChoose: (suggestion: Suggestion) => void;
  onRemoveRecent: (text: string) => void;
}> = ({ id, groups, query, activeIndex, onHover, onChoose, onRemoveRecent }) => {
  const { t } = useTranslation(['search']);
  let flatIndex = -1;
  return (
    <ul
      id={id}
      role="listbox"
      aria-label={t('search:searchLocation')}
      // Near-opaque: this list sits over a map and over page content,
      // and anything that shows through it makes the rows hard to read.
      className="absolute z-30 w-full mt-1 bg-white/[0.98] backdrop-blur-md border border-neutral-200/80 rounded-2xl shadow-lg shadow-black/10 max-h-[26rem] overflow-y-auto py-1"
    >
      {groups.map((group) => (
        <React.Fragment key={group.labelKey || 'primary'}>
          {group.labelKey && (
            <li role="presentation" className="px-4 pt-2 pb-1 text-[11px] font-semibold uppercase tracking-wide text-neutral-400">
              {t(group.labelKey)}
            </li>
          )}
          {group.suggestions.map((suggestion) => {
            flatIndex += 1;
            const index = flatIndex;
            const Icon = iconFor(suggestion);
            const isActive = index === activeIndex;
            return (
              <li
                key={suggestion.id}
                id={`${id}-option-${index}`}
                role="option"
                aria-selected={isActive}
                onMouseDown={(event) => {
                  event.preventDefault();
                  onChoose(suggestion);
                }}
                onMouseEnter={() => onHover(index)}
                className={`group flex items-center gap-3 px-4 py-2.5 cursor-pointer transition-colors ${isActive ? 'bg-neutral-100' : 'hover:bg-neutral-50'}`}
              >
                <Icon className="w-4 h-4 text-neutral-400 flex-shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="text-sm text-neutral-700 truncate">
                    {suggestion.type === 'query' ? suggestion.title : <Highlighted text={suggestion.title} query={query} />}
                  </div>
                  {suggestion.subtitle && <div className="text-xs text-neutral-500 truncate">{suggestion.subtitle}</div>}
                </div>
                {suggestion.type === 'recent' && (
                  <button
                    type="button"
                    aria-label={t('search:suggestions.remove')}
                    onMouseDown={(event) => {
                      event.preventDefault();
                      event.stopPropagation();
                      onRemoveRecent(suggestion.text);
                    }}
                    className="opacity-0 group-hover:opacity-100 text-neutral-400 hover:text-neutral-700 transition-opacity"
                  >
                    <XMarkIcon className="w-4 h-4" />
                  </button>
                )}
              </li>
            );
          })}
        </React.Fragment>
      ))}
    </ul>
  );
};

export default SuggestionList;
