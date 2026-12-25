import type { SoftIconName } from '@/src/shared/illustrations/types';

/** The picture for one line of the dashboard's recent activity. */
export function activityIcon(type: string): SoftIconName {
  switch (type) {
    case 'user': return 'user';
    case 'property': return 'home';
    case 'inquiry': return 'envelope';
    case 'verification': return 'docCheck';
    case 'discount': return 'ticket';
    default: return 'clock';
  }
}
