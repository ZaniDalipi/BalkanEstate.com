import type { AgentRequest } from './agentRequest';

/** The badge colours of a request's status. */
export function agentRequestStatusColor(status: string): string {
  switch (status) {
    case 'pending': return 'bg-yellow-100 text-yellow-800';
    case 'assigned': return 'bg-blue-100 text-blue-800';
    case 'contacted': return 'bg-purple-100 text-purple-800';
    case 'completed': return 'bg-green-100 text-green-800';
    case 'cancelled': return 'bg-red-100 text-red-800';
    default: return 'bg-gray-100 text-gray-800';
  }
}

/** The badge colours of a request's outcome. */
export function agentRequestOutcomeColor(outcome: string): string {
  switch (outcome) {
    case 'success': return 'bg-green-100 text-green-800';
    case 'no_response': return 'bg-gray-100 text-gray-800';
    case 'not_interested': return 'bg-red-100 text-red-800';
    case 'pending': return 'bg-yellow-100 text-yellow-800';
    default: return 'bg-gray-100 text-gray-800';
  }
}

/** The search box matches the email or place (any case) or the phone as typed; an empty box matches all. */
export function matchesAgentRequestSearch(request: Pick<AgentRequest, 'email' | 'phone' | 'location'>, searchQuery: string): boolean {
  if (searchQuery) {
    const query = searchQuery.toLowerCase();
    return request.email.toLowerCase().includes(query) ||
           request.phone.includes(query) ||
           request.location.toLowerCase().includes(query);
  }
  return true;
}
