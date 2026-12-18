import React from 'react';
import { useTranslation } from 'react-i18next';
import { AppLink } from '@/src/app/router/AppLink';
import { paths } from '@/src/app/router/paths';
import { EXPLORER_COUNTRIES } from '../../domain/explorerCountries';
import { STATIC_EXPLORER } from '../staticExplorer';
import { CountryDetailsCard } from './CountryDetailsCard';
import { CountrySelector } from './CountrySelector';
import { ExplorerLayout, MAP_FRAME_STYLE } from './ExplorerLayout';
import { ExplorerSearchBar } from './ExplorerSearchBar';

/**
 * What stands in while the map code loads, and if it never does. It draws the
 * real controls from the explorer at rest, inside the same layout, with an
 * empty frame where the map goes, so the live section replaces it without
 * moving anything (no layout shift). It is inert: nothing in it can be
 * pressed until the live one arrives. For crawlers and screen readers it also
 * holds a plain list of the ten countries, each a real link to its "property
 * for sale" page, which takes no room on screen.
 */
export const ExplorerFallback: React.FC = () => {
  const { t } = useTranslation(['home', 'common']);
  return (
    <ExplorerLayout
      sectionProps={{ 'aria-busy': true }}
      wrap={(slot, node) => <div data-slot={slot} {...({ inert: '' } as object)}>{node}</div>}
      map={<div className="relative w-full overflow-hidden rounded-[28px] border border-[var(--bx-border)] bg-[var(--bx-sea)] shadow-[var(--bx-shadow)]" style={MAP_FRAME_STYLE}>
        <nav aria-label={t('home:explorer.countriesLabel', 'Choose a country')} className="sr-only">
          <ul>
            {EXPLORER_COUNTRIES.map((c) => (
              <li key={c.key}><AppLink to={paths.market('sale', c.marketSlug)}>{t(`common:countries.${c.key}`, c.name)}</AppLink></li>
            ))}
          </ul>
        </nav>
      </div>}
      search={<ExplorerSearchBar explorer={STATIC_EXPLORER} />}
      countries={<CountrySelector explorer={STATIC_EXPLORER} />}
      card={<CountryDetailsCard explorer={STATIC_EXPLORER} reduceMotion />}
    />
  );
};
