import type { CostSegmentId } from '../../../domain/costSegments';

/** Semantic colours, from the app's chart palette. Always paired with text. */
export const SEGMENT_COLOR: Record<CostSegmentId, string> = {
  ownMoney: '#10B981', // emerald — buyer's own money
  principal: '#0252CD', // brand blue — borrowed principal
  interest: '#F59E0B', // amber — interest
  expenses: '#8B5CF6', // purple — additional expenses
};
