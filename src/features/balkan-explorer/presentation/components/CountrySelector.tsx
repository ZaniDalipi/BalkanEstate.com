import React from 'react';
import { useTranslation } from 'react-i18next';
import type { BalkanExplorer } from '../hooks/useBalkanExplorer';
import { useCountryName } from '../hooks/useCountryName';
import { CountryCount } from './CountryCount';

/**
 * The country list: a standard group of toggle buttons that does everything
 * the map does, so the feature works without the map (keyboard, screen
 * reader, map failing to draw). The chips wrap onto as many rows as they need;
 * nothing scrolls sideways.
 */
export const CountrySelector: React.FC<{ explorer: BalkanExplorer }> = ({ explorer }) => {
  const { t } = useTranslation('home');
  const nameOf = useCountryName();
  return (
    <div role="group" aria-label={t('explorer.countriesLabel', 'Choose a country')}
      className="flex flex-wrap gap-2">
      {explorer.countries.map((c) => {
        const selected = explorer.selected?.key === c.key;
        return (
          <button
            key={c.key} type="button" aria-pressed={selected}
            onClick={() => explorer.selectCountry(selected ? null : c.key)}
            onPointerEnter={(e) => { if (e.pointerType === 'mouse') explorer.setHoveredKey(c.key); }}
            onPointerLeave={() => explorer.setHoveredKey(null)}
            onFocus={() => explorer.setHoveredKey(c.key)}
            onBlur={() => explorer.setHoveredKey(null)}
            className={`flex min-h-[44px] max-w-full items-center gap-2 rounded-full border px-3.5 text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[var(--bx-focus)] ${
              selected
                ? 'border-transparent bg-[var(--bx-accent)] text-white shadow-md'
                : 'border-[var(--bx-border)] bg-[var(--bx-surface)] text-[var(--bx-ink)] hover:bg-[var(--bx-surface-strong)]'}`}
          >
            <span aria-hidden="true" className="text-lg leading-none">{c.flag}</span>
            <span className="min-w-0 truncate">{nameOf(c)}</span>
            <CountryCount stats={explorer.stats} code={c.code} className={`text-xs ${selected ? 'text-white/85' : 'text-[var(--bx-ink-soft)]'}`} />
          </button>
        );
      })}
    </div>
  );
};
