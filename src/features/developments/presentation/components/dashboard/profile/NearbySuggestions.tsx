import React from 'react';
import { useTranslation } from 'react-i18next';
import { MapPinned, Plus } from 'lucide-react';
import type { NearbyPlace } from '../../../../domain/types';
import type { useNearbySuggestions } from './useNearbySuggestions';
import { Shimmer } from '../../shared/Shimmer';

interface NearbySuggestionsProps {
  state: ReturnType<typeof useNearbySuggestions>;
  asked: boolean;
  onAsk: () => void;
  onAdd: (place: NearbyPlace) => void;
}

/**
 * "Suggest from the map": the closest school, shop, park… with an estimated
 * time. Each one is added as an ordinary row the owner can still correct; the
 * estimate is said to be one.
 */
export const NearbySuggestions: React.FC<NearbySuggestionsProps> = ({ state, asked, onAsk, onAdd }) => {
  const { t } = useTranslation('developments');
  const box = 'rounded-xl border border-dashed border-slate-300 p-3';

  if (!state.hasPin) {
    return <p className={`${box} text-sm text-slate-600`}>{t('profile.nearby.noPin', 'Set the residence’s position on the map (Details & settings) to get suggestions.')}</p>;
  }
  if (!asked) {
    return (
      <button type="button" onClick={onAsk} className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-300 px-3 text-sm font-semibold text-slate-800 hover:border-primary/50 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
        <MapPinned className="h-4 w-4" aria-hidden="true" />
        {t('profile.nearby.suggest', 'Suggest places from the map')}
      </button>
    );
  }
  if (state.isLoading) {
    return (
      <div role="status" aria-busy="true" className={box}>
        <p className="mb-2 text-xs text-slate-500">{t('profile.nearby.loading', 'Looking around the residence…')}</p>
        <div className="flex flex-wrap gap-2">
          {[28, 36, 24, 32].map((w) => (
            <Shimmer key={w} className="h-11" style={{ width: `${w * 4}px` }} />
          ))}
        </div>
      </div>
    );
  }
  if (state.isError) {
    return (
      <div role="alert" className={`${box} flex flex-wrap items-center gap-3 text-sm text-red-700`}>
        {t('profile.nearby.failed', 'The map places could not be loaded. You can still add places yourself.')}
        <button type="button" onClick={state.retry} className="min-h-[44px] font-semibold text-primary underline-offset-4 hover:underline">
          {t('inventory.retry', 'Retry')}
        </button>
      </div>
    );
  }
  if (state.loaded && state.suggestions.length === 0) {
    return <p className={`${box} text-sm text-slate-600`}>{t('profile.nearby.none', 'No other places were found within about 1.5 km.')}</p>;
  }

  return (
    <div className={box}>
      <p className="mb-2 text-xs text-slate-500">{t('profile.nearby.estimate', 'Times are estimated from the distance. Check them before saving.')}</p>
      <ul className="flex flex-wrap gap-2">
        {state.suggestions.map((p) => {
          const label = `${t(`profile.nearby.kinds.${p.kind}`)}${p.name ? ` · ${p.name}` : ''} · ${t(`profile.nearby.time.${p.mode}`, { n: p.minutes })}`;
          return (
            <li key={p.kind}>
              <button
                type="button"
                onClick={() => onAdd(p)}
                aria-label={t('profile.nearby.addSuggestion', { place: label, defaultValue: 'Add {{place}}' })}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-primary/[0.07] px-3 text-sm text-primary hover:bg-primary/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                {label}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
};
