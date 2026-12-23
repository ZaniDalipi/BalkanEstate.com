/** The figures the admin header and dashboard show (`/admin/stats`). */
export interface AdminStats {
  overview: {
    totalUsers: number;
    totalAgents: number;
    totalAgencies: number;
    totalProperties: number;
    activeDiscountCodes: number;
    totalInquiries?: number;
    newInquiries?: number;
    unverifiedUsers?: number;
    pendingProperties?: number;
    pendingVillas?: number;
  };
  recentActivity?: {
    type: string;
    message: string;
    timestamp: string;
    user?: string;
  }[];
  trends?: {
    users: number;
    properties: number;
    inquiries: number;
  };
}

/** An agent whose licence is waiting for review. */
export interface PendingLicenseAgent {
  _id: string;
  name: string;
  email: string;
  avatarUrl?: string;
  /** Their generated character, shown when there is no uploaded photo. */
  avatarOptions?: string;
  gender?: 'male' | 'female' | 'other';
  createdAt: string;
}

export type HeatmapRange = 'today' | 'week' | 'month';

/** Where visitors go and what they click, for one date range. */
export interface NavigationHeatmapData {
  pageViews: Array<{ path: string; views: number; uniqueVisitors: number }>;
  buttonClicks: Array<{ button: string; page: string; clicks: number }>;
  userFlows: Array<{ flow: string; count: number }>;
  deviceBreakdown: Record<string, number>;
  subscriptionFunnel: {
    pricingPageViews: number;
    subscribeButtonClicks: number;
    modalOpened: number;
    checkoutStarted: number;
    completed: number;
  };
  dateRange: string;
}
