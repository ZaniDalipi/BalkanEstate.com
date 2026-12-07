import type { DevelopmentBuilding, DevelopmentCategory } from '../types';

/** Project types whose homes are villas or houses grouped in zones rather than stacked on floors. */
const ZONE_CATEGORIES: readonly DevelopmentCategory[] = ['resort', 'villa_complex'];

/** Whether a project of this type adds zones ("Villas – Phase 1") as well as apartment blocks. */
export const usesZones = (category: DevelopmentCategory | undefined): boolean =>
  !!category && ZONE_CATEGORIES.includes(category);

/** A zone keeps its homes on one level, so it has no floor step. */
export const isZone = (b: Pick<DevelopmentBuilding, 'kind'> | undefined): boolean => b?.kind === 'zone';
