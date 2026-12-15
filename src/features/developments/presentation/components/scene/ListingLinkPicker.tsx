import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Search, Check, X } from 'lucide-react';
import { useAttachableListings } from '../../hooks/useScenes';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { formatPrice } from '../../../domain/format';

interface ListingLinkPickerProps {
  developmentId: string;
  /** The currently linked listing id (encoded), if any. */
  value: string;
  /** Called with the chosen listing id and its title (for the hotspot label). */
  onPick: (listingId: string, title: string) => void;
  onClear: () => void;
}

/**
 * Searchable picker over every listing the owner controls (their own plus any
 * from an agency they run), so a scene region can be linked straight to one of
 * their listings — "place my listing on the facade" — without pasting an id.
 */
export const ListingLinkPicker: React.FC<ListingLinkPickerProps> = ({
  developmentId,
  value,
  onPick,
  onClear,
}) => {
  const { t } = useTranslation('developments');
  const [q, setQ] = useState('');
  // Debounced so typing a title does not send one request per keystroke.
  const debouncedQ = useDebouncedValue(q.trim(), 300);
  const { listings, isLoading } = useAttachableListings(developmentId, debouncedQ);

  const selected = listings.find((l) => l.id === value);

  return (
    <div className="space-y-2">
      {/* Current selection */}
      {value && (
        <div className="flex items-center justify-between gap-2 rounded-lg border border-primary/40 bg-primary/5 px-2 py-1.5 text-sm">
          <span className="min-w-0 truncate text-foreground">
            {selected?.title || t('scene.listingSelected', 'Listing selected')}
          </span>
          <button
            type="button"
            onClick={onClear}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            aria-label={t('editor.link.clear', 'Remove link')}
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Search */}
      <div className="relative">
        <Search className="pointer-events-none absolute left-2 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t('scene.searchListings', 'Search your listings…')}
          aria-label={t('scene.searchListings', 'Search your listings…')}
          className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white pl-8 pr-2 text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:min-h-[36px]"
        />
      </div>

      {/* Results */}
      <div className="max-h-48 overflow-y-auto rounded-lg border border-border">
        {isLoading ? (
          <p className="px-3 py-2 text-xs text-muted-foreground">{t('editor.link.loading', 'Loading…')}</p>
        ) : listings.length === 0 ? (
          <p className="px-3 py-2 text-xs text-muted-foreground">{t('scene.noListingsFound', 'No listings found.')}</p>
        ) : (
          <ul>
            {listings.map((l) => {
              const isSel = l.id === value;
              return (
                <li key={l.id}>
                  <button
                    type="button"
                    onClick={() => onPick(l.id, l.title)}
                    aria-pressed={isSel}
                    className="flex min-h-[44px] w-full items-center gap-2 px-2 py-1.5 text-left text-sm hover:bg-slate-50 focus-visible:bg-slate-50 focus-visible:outline-none"
                  >
                    {l.imageUrl ? (
                      <img src={l.imageUrl} alt="" className="h-9 w-9 shrink-0 rounded object-cover" />
                    ) : (
                      <span className="h-9 w-9 shrink-0 rounded bg-muted" aria-hidden="true" />
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-foreground">{l.title || t('scene.listingSelected', 'Listing selected')}</span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {[l.city, l.price ? formatPrice(l.price) : null].filter(Boolean).join(' · ')}
                      </span>
                    </span>
                    {isSel && <Check className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
};
