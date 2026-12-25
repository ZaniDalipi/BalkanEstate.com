import type { MeasurementPoint } from '../../../domain/measureMath';

export type { MeasurementPoint };

export interface SavedMeasurement {
  id: string;
  name?: string;
  points: MeasurementPoint[];
  type: 'distance' | 'area';
  distance?: number; // meters
  area?: number; // square meters
  perimeter?: number; // meters
  address?: string;
  notes?: string;
  /** A Date when made here; the server's JSON gives an ISO string. */
  createdAt: Date | string;
}
