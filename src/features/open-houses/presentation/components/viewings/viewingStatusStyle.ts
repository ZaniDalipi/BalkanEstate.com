import type { ViewingStatus } from '../../../domain/viewingRequest';

/** Each status's label (key and English) and badge colours. */
export const VIEWING_STATUS_STYLE: Record<ViewingStatus, { labelKey: string; defaultLabel: string; bg: string; text: string; dot: string }> = {
  pending: { labelKey: 'property:viewings.status.pending', defaultLabel: 'Pending', bg: 'bg-amber-50/60', text: 'text-amber-700', dot: 'bg-amber-400' },
  confirmed: { labelKey: 'property:viewings.status.approved', defaultLabel: 'Approved', bg: 'bg-green-50/60', text: 'text-green-700', dot: 'bg-green-400' },
  cancelled: { labelKey: 'property:viewings.status.declined', defaultLabel: 'Declined', bg: 'bg-red-50/60', text: 'text-red-700', dot: 'bg-red-400' },
  completed: { labelKey: 'property:viewings.status.completed', defaultLabel: 'Completed', bg: 'bg-blue-50/60', text: 'text-blue-700', dot: 'bg-blue-400' },
};
