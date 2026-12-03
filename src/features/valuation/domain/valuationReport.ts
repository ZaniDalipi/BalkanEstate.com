/** How a valuation report reads: confidence level, reference, adjustments shown. Pure. */
import type { PropertyValuation, ValuationBreakdown } from './valuation';

export type ConfidenceLevel = 'high' | 'medium' | 'low';

export const confidenceLevel = (score: number): ConfidenceLevel =>
  score >= 75 ? 'high' : score >= 50 ? 'medium' : 'low';

/** Short reference for the report header: the id's last six characters, or LOCAL. */
export const reportReference = (id?: string): string => (id || '').slice(-6).toUpperCase() || 'LOCAL';

/** The breakdown adjustments that changed the value, in report order. */
export const ADJUSTMENT_FIELDS = ['locationAdjustment', 'conditionAdjustment', 'amenitiesAdjustment', 'ageAdjustment'] as const;
export type AdjustmentField = typeof ADJUSTMENT_FIELDS[number];

export const nonZeroAdjustments = (breakdown: ValuationBreakdown): { field: AdjustmentField; value: number }[] =>
  ADJUSTMENT_FIELDS.map(field => ({ field, value: breakdown[field] })).filter(adj => adj.value !== 0);

/** The room types beyond bedrooms and bathrooms that the summary lists when present. */
export const EXTRA_ROOM_FIELDS = ['livingRooms', 'kitchens', 'diningRooms', 'toilets', 'storageRooms', 'offices'] as const;
export type ExtraRoomField = typeof EXTRA_ROOM_FIELDS[number];

export const presentExtraRooms = (v: PropertyValuation): { field: ExtraRoomField; value: number }[] =>
  EXTRA_ROOM_FIELDS.flatMap(field => {
    const value = v[field];
    return typeof value === 'number' && value > 0 ? [{ field, value }] : [];
  });
