import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { useBalkanExplorer, type ExplorerNavigateOptions } from '../hooks/useBalkanExplorer';
import { useInViewOnce } from '../hooks/useInViewOnce';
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

  return (
    <ExplorerLayout
      sectionProps={{ ref, onKeyDown: (e) => { if (e.key === 'Escape' && explorer.selected) explorer.reset(); } }}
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
