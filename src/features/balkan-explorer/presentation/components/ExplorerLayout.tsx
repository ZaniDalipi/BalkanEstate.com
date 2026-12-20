import React from 'react';
import { EXPLORER_SECTION_ID } from '../../domain/explorerShareLink';
import { ExplorerHeader } from './ExplorerHeader';
import { PANEL } from './panelStyle';

interface Props {
  map: React.ReactNode;
  search: React.ReactNode;
  countries: React.ReactNode;
  card: React.ReactNode;
  sectionProps?: React.HTMLAttributes<HTMLElement> & { ref?: React.Ref<HTMLElement> };
  /** Wrapper props per slot (the live section animates them in). */
  wrap?: (slot: 'search' | 'countries' | 'card', node: React.ReactNode) => React.ReactNode;
}

/**
 * The section's arrangement, shared by the live section and its loading
 * stand-in so both occupy exactly the same space. Phones read top to bottom:
 * search, map, countries, details. From `lg` the map spans the full width and
 * the search, countries and details sit in a row beneath it.
 */
export const ExplorerLayout: React.FC<Props> = ({ map, search, countries, card, sectionProps, wrap = (_, n) => n }) => (
  <section id={EXPLORER_SECTION_ID} aria-labelledby="balkan-explorer-title" {...sectionProps} className="bx-scope bx-desktop-only relative overflow-hidden px-4 py-14 sm:px-8 sm:py-20 xl:px-12">
    <ExplorerHeader />
    <div className="mx-auto mt-8 grid w-full max-w-[1500px] gap-4 lg:grid-cols-3 lg:gap-x-6">
      <div className="lg:col-start-1 lg:row-start-2">{wrap('search', <div className={PANEL}>{search}</div>)}</div>
      <div className="mx-auto w-full max-w-[680px] lg:col-span-3 lg:row-start-1 lg:max-w-none">{map}</div>
      <div className="min-w-0 lg:col-start-2 lg:row-start-2">{wrap('countries', countries)}</div>
      <div className="lg:col-start-3 lg:row-start-2">{wrap('card', card)}</div>
    </div>
  </section>
);
