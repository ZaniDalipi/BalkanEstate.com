import type { EntityType, Period } from '../domain/viewStats';

/** Query keys of the view statistics (same shapes as before the move). */
export const viewStatsKeys = {
  all: ['viewStats'] as const,
  entity: (type: EntityType, id: string, period: Period) => [...viewStatsKeys.all, 'entity', type, id, period] as const,
  myProperties: (period: Period) => [...viewStatsKeys.all, 'myProperties', period] as const,
  myAgent: (period: Period) => [...viewStatsKeys.all, 'myAgent', period] as const,
  myAgency: (period: Period) => [...viewStatsKeys.all, 'myAgency', period] as const,
  comparison: () => [...viewStatsKeys.all, 'comparison'] as const,
  dashboard: () => [...viewStatsKeys.all, 'dashboard'] as const,
  report: (period: Period) => [...viewStatsKeys.all, 'report', period] as const,
};
