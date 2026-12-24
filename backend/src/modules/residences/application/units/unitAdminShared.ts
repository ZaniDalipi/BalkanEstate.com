import mongoose from 'mongoose';
import { IDevelopmentUnit } from '../../infrastructure/models/DevelopmentUnit';
import { type DashboardUnitJSON, toDashboardUnits } from './unitList';

export type Id = mongoose.Types.ObjectId | string;

export const LIVE = { $exists: false } as const;

export const toDashboardUnit = async (developmentId: Id, unit: IDevelopmentUnit): Promise<DashboardUnitJSON> =>
  (await toDashboardUnits(developmentId, [unit]))[0];

/** Unit numbers sort naturally ("2" before "10"). */
export const NUMERIC_COLLATION = { locale: 'en', numericOrdering: true } as const;
