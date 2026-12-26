import type { SoftIconName } from '@/src/shared/illustrations';
import type { AchievementType } from '../types';

/** The medal of each kind: its picture, its dark ground and its ring. */
export const TYPE_LOOK: Record<AchievementType, { icon: SoftIconName; ground: string; ring: string; accent: string }> = {
  award: { icon: 'trophy', ground: '#1c1a14', ring: '#c9a84c', accent: '#f5e6b8' },
  certification: { icon: 'gradCap', ground: '#0f1628', ring: '#3b82f6', accent: '#bfdbfe' },
  milestone: { icon: 'star', ground: '#1a0e28', ring: '#a855f7', accent: '#e9d5ff' },
  recognition: { icon: 'medal1', ground: '#0a1f14', ring: '#10b981', accent: '#a7f3d0' },
  membership: { icon: 'users', ground: '#041a20', ring: '#06b6d4', accent: '#a5f3fc' },
};
