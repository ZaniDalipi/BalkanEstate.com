import type { SoftIconName } from '@/src/shared/illustrations';
import type { Season } from '../../../domain/sunArc';

// Season icons and labels
export const SEASONS: { id: Season; icon: SoftIconName; label: string }[] = [
  { id: 'spring', icon: 'flower', label: 'Spring' },
  { id: 'summer', icon: 'sun', label: 'Summer' },
  { id: 'autumn', icon: 'leafAutumn', label: 'Autumn' },
  { id: 'winter', icon: 'snowflake', label: 'Winter' },
];
