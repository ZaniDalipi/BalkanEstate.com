/** A become-an-agent request as the admin reviews it, and the request counts. */
export interface AgentRequest {
  _id: string;
  email: string;
  phone: string;
  location: string;
  propertyDescription: string;
  status: 'pending' | 'assigned' | 'contacted' | 'completed' | 'cancelled';
  outcome?: 'success' | 'no_response' | 'not_interested' | 'pending';
  assignedAgents: Array<{
    _id: string;
    agentId: string;
    userId?: {
      name: string;
      email: string;
    };
  }>;
  contactedBy?: {
    _id: string;
    agentId: string;
    userId?: {
      name: string;
    };
  };
  notes?: string;
  emailsSent: number;
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AgentRequestStats {
  total: number;
  byStatus: Record<string, number>;
  byOutcome: Record<string, number>;
  successRate: number;
  avgEmailsSent: number | string;
  totalEmailsSent: number;
  topLocations: Array<{ _id: string; count: number }>;
}
