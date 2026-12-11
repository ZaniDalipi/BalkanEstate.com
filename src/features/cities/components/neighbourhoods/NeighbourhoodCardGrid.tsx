import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import type { SuburbEntry, NeighbourhoodFacts } from '@/src/shared/types/suburb.types';
import { useRefreshing } from '@/src/features/developments/components/shared/useRefreshing';
import { factsFor } from '../../utils/neighbourhoodFacts';
import type { NeighbourhoodTierFilter } from '../../utils/neighbourhoodTiers';
import NeighbourhoodCard from './NeighbourhoodCard';
import { NeighbourhoodCardSkeletonGrid } from './NeighbourhoodCardSkeleton';
import { TIER_DEFAULTS } from './tierStyles';

interface Props {
  suburbs: SuburbEntry[];
  filter: NeighbourhoodTierFilter;
  facts: readonly NeighbourhoodFacts[] | undefined;
  onOpen: (suburb: SuburbEntry) => void;
  onViewListings: (suburb: SuburbEntry) => void;
  onShowAll: () => void;
}

/** The cards of one price band; placeholders for a moment whenever the band changes. */
const NeighbourhoodCardGrid: React.FC<Props> = ({ suburbs, filter, facts, onOpen, onViewListings, onShowAll }) => {
  const { t } = useTranslation();
  const reduced = useReducedMotion();
  const refreshing = useRefreshing(filter);
  const k = 'exploreCities:ui.neighbourhoodCards';

  if (refreshing) return <NeighbourhoodCardSkeletonGrid count={Math.min(6, Math.max(3, suburbs.length))} />;

  if (suburbs.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-10 text-center gap-3">
        <p className="text-sm text-neutral-500">
          {t(`${k}.emptyTier`, {
            tier: t(`${k}.filters.${filter}`, TIER_DEFAULTS[filter]),
            defaultValue: 'No {{tier}} neighbourhoods in this city.',
          })}
        </p>
        <button type="button" onClick={onShowAll} className="min-h-[44px] px-4 rounded-lg text-sm font-semibold text-primary hover:bg-primary/5">
          {t(`${k}.showAll`, 'Show all neighbourhoods')}
        </button>
      </div>
    );
  }

  return (
    <motion.div
      key={filter}
      initial={{ opacity: 0, y: reduced ? 0 : 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduced ? 0.15 : 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
    >
      {suburbs.map(suburb => (
        <NeighbourhoodCard
          key={suburb.name}
          suburb={suburb}
          imageUrl={factsFor(facts, suburb.name)?.image?.url ?? null}
          onOpen={onOpen}
          onViewListings={onViewListings}
        />
      ))}
    </motion.div>
  );
};

export default NeighbourhoodCardGrid;
