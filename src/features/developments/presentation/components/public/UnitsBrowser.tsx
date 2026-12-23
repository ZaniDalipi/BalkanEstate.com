import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { motion, useReducedMotion } from 'framer-motion';
import { parseAsString, useQueryState } from 'nuqs';
import type { PublicUnit } from '../../../domain/types';
import { AVAILABILITY_ORDER } from '../../../domain/availability';
import { UnitCard } from './UnitCard';
import { companionsOf } from '../../../domain/unitCompanions';
import { EmptyState } from '../shared/States';
import { GLASS_BUTTON } from './story/glassButtons';
import { UnitsGridSkeleton } from './loading/UnitsGridSkeleton';
import { useRefreshing } from '../shared/useRefreshing';

interface UnitsBrowserProps {
  /** Units already narrowed by the shared explorer filters. */
  units: PublicUnit[];
  /** Every unit of the residence, so a card can name its extras even when filters hide them. */
  allUnits?: PublicUnit[];
  slug: string;
  onOpenUnit?: (unitId: string) => void;
  /** Whether filters are narrowing `units` (changes the empty-state copy). */
  filtered?: boolean;
  /** The homes are still being fetched: placeholders, never "no units". */
  loading?: boolean;
}

const PAGE = 24;

/**
 * Responsive grid of unit cards for the units the shared filters let
 * through (availability, beds, area… live in UnitFilters / the explorer, so
 * the grid and the facade always agree). Adds a building picker for
 * multi-building residences; pursuable units sort first. While the homes
 * load, and for a moment each time a filter or the building changes what is
 * listed, placeholder cards shimmer; then the new cards fade in.
 */
export const UnitsBrowser: React.FC<UnitsBrowserProps> = ({ units, allUnits, slug, onOpenUnit, filtered, loading }) => {
  const reduced = useReducedMotion();
  const unitsById = useMemo(() => new Map((allUnits ?? units).map((u) => [u.id, u])), [allUnits, units]);
  const { t } = useTranslation('developments');
  // In the link like the filters (`?block=`), so a reload or a shared link lists the same homes.
  const [chosenBuilding, setBuilding] = useQueryState('block', parseAsString);
  const [limit, setLimit] = useState(PAGE);

  const buildingNames = useMemo(
    () => Array.from(new Set(units.map((u) => u.buildingName).filter((b): b is string => !!b))),
    [units]
  );
  // Judged by every home: a filter that empties the building must not list the others.
  const building = chosenBuilding && (allUnits ?? units).some((u) => u.buildingName === chosenBuilding) ? chosenBuilding : 'all';

  const shown = useMemo(() => {
    const rank = (u: PublicUnit) => AVAILABILITY_ORDER.indexOf(u.availability);
    return units
      .filter((u) => building === 'all' || u.buildingName === building)
      .slice()
      .sort((a, b) => rank(a) - rank(b) || a.unitNumber.localeCompare(b.unitNumber, undefined, { numeric: true }));
  }, [units, building]);

  const signature = useMemo(() => `${building}|${shown.map((u) => u.id).join(',')}`, [building, shown]);
  const refreshing = useRefreshing(signature);

  if (loading) return <UnitsGridSkeleton count={6} />;
  if (units.length === 0) {
    return <EmptyState title={filtered ? t('units.noneForFilter', 'No units match this filter.') : t('unit.none', 'No units yet.')} />;
  }

  return (
    <div>
      {(buildingNames.length > 1 || building !== 'all') && (
        <div className="mb-4 flex justify-end">
          <select
            value={building}
            onChange={(e) => void setBuilding(e.target.value === 'all' ? null : e.target.value)}
            className="thumb-glass relative min-h-[44px] rounded-full px-4 text-sm font-medium text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            aria-label={t('detail.buildings', 'Buildings')}
          >
            <option value="all">{t('units.allBuildings', 'All buildings')}</option>
            {buildingNames.map((b) => (
              <option key={b} value={b}>{b}</option>
            ))}
          </select>
        </div>
      )}

      {refreshing ? (
        <UnitsGridSkeleton count={Math.max(1, Math.min(shown.length, limit, 6))} />
      ) : shown.length === 0 ? (
        <EmptyState title={t('units.noneForFilter', 'No units match this filter.')} />
      ) : (
        <>
          <motion.div
            key={signature}
            initial={{ opacity: 0, y: reduced ? 0 : 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reduced ? 0.15 : 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
          >
            {shown.slice(0, limit).map((u) => (
              <UnitCard key={u.id} unit={u} slug={slug} onOpen={onOpenUnit} companions={companionsOf(u, unitsById)} />
            ))}
          </motion.div>
          {shown.length > limit && (
            <div className="mt-6 flex justify-center">
              <button
                type="button"
                onClick={() => setLimit((l) => l + PAGE)}
                className={GLASS_BUTTON.secondary}
              >
                {t('explorer.showMore', { count: shown.length - limit, defaultValue: 'Show more ({{count}})' })}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};
