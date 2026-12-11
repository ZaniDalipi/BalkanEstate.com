import { apiRequest } from '@/src/infrastructure/api';
import type { AvailabilityData } from '../domain/viewingSchedule';

/** A listing's viewing hours and the slots already booked. */
export const getViewingAvailability = (propertyId: string, signal?: AbortSignal) =>
    apiRequest<AvailabilityData>(`/viewings/availability/${propertyId}`, { signal });

export interface ViewingRequestBody {
    propertyId: string;
    date: string;
    timeSlot: string;
    visitorName: string;
    visitorEmail: string;
    visitorPhone?: string;
    visitorMessage?: string;
}

/** Ask the owner for a viewing. A taken slot answers 409. */
export const requestViewing = (body: ViewingRequestBody) => apiRequest('/viewings', { method: 'POST', body });
