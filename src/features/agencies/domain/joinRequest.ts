/** An agent's request to join an agency, as the join-request endpoints send it (agent populated). */
export interface JoinRequest {
  id: string;
  agentId: {
    id: string;
    _id?: string;
    name: string;
    email: string;
    phone: string;
    avatarUrl?: string;
    /** Their generated character, for when there is no uploaded photo. */
    avatarOptions?: string;
    gender?: 'male' | 'female' | 'other';
    licenseNumber?: string;
    totalSalesValue?: number;
    propertiesSold?: number;
  };
  status: 'pending' | 'approved' | 'rejected';
  message?: string;
  requestedAt: string;
  respondedAt?: string;
}

export type JoinRequestFilter = 'all' | JoinRequest['status'];

export const filterJoinRequests = (requests: readonly JoinRequest[], filter: JoinRequestFilter): JoinRequest[] =>
  filter === 'all' ? [...requests] : requests.filter(r => r.status === filter);

export const pendingCount = (requests: readonly { status: string }[]): number =>
  requests.filter(r => r.status === 'pending').length;
