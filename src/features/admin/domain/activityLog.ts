/** The activity log, its dashboard summary, the heatmap and recent subscriptions. */
export interface ActivityItem {
  _id: string;
  eventType: string;
  category: string;
  action: string;
  label?: string;
  value?: number;
  pagePath?: string;
  pageTitle?: string;
  targetType?: string;
  targetId?: string;
  userId?: {
    _id: string;
    name: string;
    email: string;
    role: string;
  };
  deviceType?: string;
  browser?: string;
  country?: string;
  ipAddress?: string;
  timestamp: string;
}

export interface DashboardStats {
  subscriptionClicks: { value: number; change: string };
  subscriptionCompletions: { value: number; change: string };
  conversionRate: { value: string; change: string };
  pageViews: { value: number; change: string };
  newUsers: { value: number; change: string };
  newProperties: number;
  newInquiries: number;
}

export interface HeatmapData {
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
}

export interface SubscriptionEvent {
  _id: string;
  eventType: string;
  userId?: { name: string; email: string };
  productId?: string;
  amount?: number;
  currency?: string;
  eventDate: string;
}
