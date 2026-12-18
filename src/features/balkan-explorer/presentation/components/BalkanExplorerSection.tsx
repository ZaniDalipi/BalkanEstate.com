import React, { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { useBalkanExplorer, type ExplorerNavigateOptions } from '../hooks/useBalkanExplorer';
import { useInViewOnce } from '../hooks/useInViewOnce';
import { countryFromSearch } from '../../domain/explorerShareLink';
import { BalkanMap } from './BalkanMap';
import { CountryDetailsCard } from './CountryDetailsCard';
import { CountrySelector } from './CountrySelector';
import { ExplorerLayout } from './ExplorerLayout';
import { ExplorerSearchBar } from './ExplorerSearchBar';

export interface BalkanExplorerSectionProps {
  /** Opens a results page. `mapFirst` asks small screens to open on the map. */
  onNavigate: (path: string, options: ExplorerNavigateOptions) => void;
}

const DELAY = { search: 1.1, countries: 1.2, card: 1.3 } as const;

/**
 * "Explore the Balkans": the dotted regional map, the country list, the
 * details card and the compact search, all driven by one selection. The
 * entrance (outline, dots, markers, links, controls) plays once when the
 * section first scrolls into view and never blocks input; with reduced motion
 * everything is simply there. Ambient motion pauses while it is off screen.
 */
const BalkanExplorerSection: React.FC<BalkanExplorerSectionProps> = ({ onNavigate }) => {
  const reduceMotion = !!useReducedMotion();
  const { ref, seen, visible } = useInViewOnce<HTMLElement>(0.25);
  const explorer = useBalkanExplorer(seen, onNavigate);

  // Opened from a shared country link: bring the map into view, already on that country.
  const [linked] = useState(() => countryFromSearch(window.location.search) !== null);
  useEffect(() => {
    if (linked) ref.current?.scrollIntoView?.({ block: 'start', behavior: reduceMotion ? 'auto' : 'smooth' });
  }, [linked, ref, reduceMotion]);

  return (
    <ExplorerLayout
      sectionProps={{
        ref,
        // Esc steps back one layer: an open city dialog closes itself first (useEscapeLayer), then the country.
        onKeyDown: (e) => { if (e.key === 'Escape' && !e.defaultPrevented && explorer.selected && !explorer.askedCity) explorer.reset(); },
      }}
      wrap={(slot, node) => (
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 18 }} animate={seen ? { opacity: 1, y: 0 } : undefined}
          transition={{ duration: 0.5, delay: reduceMotion ? 0 : DELAY[slot], ease: 'easeOut' }}
        >{node}</motion.div>
      )}
      map={<BalkanMap explorer={explorer} revealed={seen} active={visible} reduceMotion={reduceMotion} />}
      search={<ExplorerSearchBar explorer={explorer} />}
      countries={<CountrySelector explorer={explorer} />}
      card={<CountryDetailsCard explorer={explorer} reduceMotion={reduceMotion} />}
    />
  );
};

export default BalkanExplorerSection;
