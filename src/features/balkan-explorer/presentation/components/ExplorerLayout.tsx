import React from 'react';
import { MAP_HEIGHT, MAP_WIDTH } from '../../domain/mapProjection';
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

/** The map's frame: the aspect ratio is fixed, so it takes its height before any map code arrives. */
export const MAP_FRAME_STYLE: React.CSSProperties = { aspectRatio: `${MAP_WIDTH} / ${MAP_HEIGHT}`, touchAction: 'pan-y' };

/**
 * The section's arrangement, shared by the live section and its loading
 * stand-in so both occupy exactly the same space. Phones read top to bottom:
 * search, map, countries, details. From `lg` the map takes the left column
 * and the other three stack on the right.
 */
export const ExplorerLayout: React.FC<Props> = ({ map, search, countries, card, sectionProps, wrap = (_, n) => n }) => (
  <section aria-labelledby="balkan-explorer-title" {...sectionProps} className="bx-scope relative overflow-hidden px-4 py-14 sm:px-8 sm:py-20 xl:px-12">
    <ExplorerHeader />
    <div className="mt-8 grid w-full gap-4 lg:grid-cols-[minmax(0,1.7fr)_minmax(340px,1fr)] lg:grid-rows-[auto_auto_1fr] lg:gap-x-8 xl:gap-x-12">
      <div className="lg:col-start-2 lg:row-start-1">{wrap('search', <div className={PANEL}>{search}</div>)}</div>
      <div className="mx-auto w-full max-w-[680px] lg:col-start-1 lg:row-span-3 lg:row-start-1 lg:max-w-none">{map}</div>
      <div className="min-w-0 lg:col-start-2 lg:row-start-2">{wrap('countries', countries)}</div>
      <div className="lg:col-start-2 lg:row-start-3 lg:self-start">{wrap('card', card)}</div>
    </div>
  </section>
);
