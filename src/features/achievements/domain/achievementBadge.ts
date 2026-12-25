import type { SoftIconName } from '@/src/shared/illustrations/types';
import type { Achievement } from './achievement';

/** The kinds of achievement, with the label and icon of each. */
export const ACHIEVEMENT_TYPES: ReadonlyArray<{ value: Achievement['type']; label: string; icon: SoftIconName }> = [
  { value: 'award', label: 'Award', icon: 'trophy' },
  { value: 'certification', label: 'Certification', icon: 'gradCap' },
  { value: 'milestone', label: 'Milestone', icon: 'star' },
  { value: 'recognition', label: 'Recognition', icon: 'medal1' },
  { value: 'membership', label: 'Membership', icon: 'users' },
];

export const getTypeIcon = (type: Achievement['type']): SoftIconName => {
  const typeConfig = ACHIEVEMENT_TYPES.find(t => t.value === type);
  return typeConfig?.icon || 'trophy';
};

/** The medal's colours for each kind. */
export const getTypeBadgeColors = (type: Achievement['type']) => {
  switch (type) {
    case 'award':
      return { bg: '#1c1a14', ring: '#c9a84c', accent: '#d4af5a', ribbon: '#111008', text: '#f5e6b8' };
    case 'certification':
      return { bg: '#0f1628', ring: '#3b82f6', accent: '#60a5fa', ribbon: '#0a0f1e', text: '#bfdbfe' };
    case 'milestone':
      return { bg: '#1a0e28', ring: '#a855f7', accent: '#c084fc', ribbon: '#120820', text: '#e9d5ff' };
    case 'recognition':
      return { bg: '#0a1f14', ring: '#10b981', accent: '#34d399', ribbon: '#061410', text: '#a7f3d0' };
    case 'membership':
      return { bg: '#041a20', ring: '#06b6d4', accent: '#22d3ee', ribbon: '#021014', text: '#a5f3fc' };
    default:
      return { bg: '#111827', ring: '#6b7280', accent: '#9ca3af', ribbon: '#0a0a0a', text: '#e5e7eb' };
  }
};
