/** The view-statistics API's shapes (requests and answers), as the server sends them. */

export type EntityType = 'property' | 'agent' | 'agency';
export type Period = '7d' | '30d' | '90d' | 'all';

export interface SubscriptionInfo {
  tier: 'free' | 'pro' | 'agency_owner' | 'agency_agent' | 'buyer';
  isPremium: boolean;
  canAccessDetailedStats: boolean;
  canAccessReports: boolean;
  canAccessInsights: boolean;
}

export interface TrackViewResponse {
  success: boolean;
  isUnique: boolean;
  viewId: string;
}

export interface DeviceBreakdown {
  desktop: number;
  mobile: number;
  tablet: number;
}

export interface TrafficSources {
  direct: number;
  search: number;
  social: number;
  email: number;
  other: number;
}

export interface ViewStats {
  totalViews: number;
  uniqueViews: number;
  avgDuration?: number;
  deviceBreakdown?: DeviceBreakdown;
  trafficSources?: TrafficSources;
}

export interface DailyView {
  _id: string;
  views: number;
  uniqueViews: number;
}

export interface HourlyView {
  _id: number;
  views: number;
}

export interface TopReferrer {
  _id: string;
  count: number;
}

export interface Insight {
  type: string;
  icon: string;
  title: string;
  message: string;
  priority: 'success' | 'warning' | 'error' | 'info';
  propertyId?: string;
  properties?: Array<{
    id: string;
    title: string;
    views?: number;
  }>;
}

export interface EntityStatsResponse {
  entityType: EntityType;
  entityId: string;
  period: Period;
  subscriptionInfo: SubscriptionInfo;
  stats: ViewStats;
  dailyViews?: DailyView[];
  hourlyDistribution?: HourlyView[];
  topReferrers?: TopReferrer[];
  entityViewStats: {
    totalViews: number;
    uniqueViews: number;
  };
  isLimited: boolean;
  upgradeMessage?: string;
}

export interface PropertyStats {
  propertyId: string;
  title: string;
  status?: string;
  isPromoted?: boolean;
  promotionTier?: string;
  price?: number;
  createdAt?: string;
  totalViews: number;
  periodViews: number;
  periodUniqueViews?: number;
  avgDuration?: number;
  imageUrl?: string;
  city?: string;
  country?: string;
  beds?: number;
  baths?: number;
  sqft?: number;
  propertyType?: string;
  saves?: number;
  inquiries?: number;
  /** Views in the period before this one (premium only) — drives the trend. */
  previousPeriodViews?: number;
  /** Views per day across the period, oldest first (premium only). */
  dailyViews?: number[];
}

export interface MyPropertiesStatsResponse {
  period: Period;
  totalProperties: number;
  totalViews: number;
  uniqueViews: number;
  avgViewsPerProperty?: number;
  propertiesStats: PropertyStats[];
  insights?: Insight[];
  topPerformers?: PropertyStats[];
  underperformers?: PropertyStats[];
  subscriptionInfo: SubscriptionInfo;
  isLimited: boolean;
  upgradeMessage?: string;
}

export interface ComparisonStats {
  thisWeek: {
    views: number;
    uniqueViews?: number;
    change: number;
  };
  lastWeek: {
    views: number;
  };
  thisMonth: {
    views: number;
    uniqueViews?: number;
    change: number;
  };
  lastMonth: {
    views: number;
  };
  subscriptionInfo: SubscriptionInfo;
  isLimited: boolean;
}

export interface DashboardProperty {
  id: string;
  title: string;
  status: string;
  isPromoted: boolean;
  promotionTier?: string;
  price: number;
  monthlyViews: number;
  monthlyUniqueViews: number;
  totalViews: number;
}

export interface RecentActivity {
  propertyTitle: string;
  deviceType: string;
  referrerType: string;
  createdAt: string;
}

export interface DashboardOverview {
  totalProperties: number;
  activeProperties: number;
  promotedProperties: number;
  totalAllTimeViews: number;
  todayViews: number;
  monthlyViews: number;
  monthlyUniqueViews: number;
  weeklyViews: number;
  avgViewsPerProperty: number;
  monthlyChange: number;
  weeklyChange: number;
}

export interface DashboardResponse {
  overview: DashboardOverview;
  properties: DashboardProperty[];
  topPerformers: DashboardProperty[];
  needsAttention: DashboardProperty[];
  insights: Insight[];
  recentActivity: RecentActivity[];
  deviceBreakdown: DeviceBreakdown | null;
  trafficSources: TrafficSources | null;
  weeklyViewsData: number[] | null;
  hourlyDistribution: number[] | null;
  subscriptionInfo: SubscriptionInfo;
  isLimited: boolean;
}

export interface ReportProperty {
  id: string;
  title: string;
  address: string;
  city: string;
  price: number;
  status: string;
  isPromoted: boolean;
  promotionTier?: string;
  totalViews: number;
  uniqueViews: number;
  avgDuration: number;
  deviceBreakdown: DeviceBreakdown;
  trafficSources: {
    direct: number;
    search: number;
    social: number;
  };
}

export interface ReportSummary {
  period: string;
  generatedAt: string;
  totalProperties: number;
  activeProperties: number;
  promotedProperties: number;
  totalViews: number;
  totalUniqueViews: number;
  avgViewsPerProperty: number;
}

export interface ReportResponse {
  report: {
    summary: ReportSummary;
    properties: ReportProperty[];
    dailyBreakdown: DailyView[];
  };
  subscriptionInfo: SubscriptionInfo;
}
