/** What each email needs to be written. */

export interface EmailConfig {
  to: string;
  subject: string;
  html: string;
  text?: string;
  category?: 'noreply' | 'alerts' | 'support' | 'inquiries';
}

// Email categories for different purposes
export type EmailCategory = 'noreply' | 'alerts' | 'support' | 'inquiries';

// Weekly statistics data structure for sellers
export interface WeeklyStatsData {
  userName: string;
  email: string;
  totalViews: number;
  viewsChange: number; // Percentage change from last week
  totalInquiries: number;
  inquiriesChange: number;
  totalSaves: number;
  savesChange: number;
  activeListings: number;
  topPerformingProperty?: {
    title: string;
    address: string;
    views: number;
    inquiries: number;
  };
  propertiesSold: number;
  totalSalesValue: number;
  period: string; // e.g., "Dec 30 - Jan 5"
}

// Agency statistics data structure
export interface AgencyWeeklyStatsData {
  agencyName: string;
  email: string;
  profileViews: number;
  profileViewsChange: number;
  uniqueProfileViews: number;
  totalAgents: number;
  totalListings: number;
  activeListings: number;
  totalInquiries: number;
  inquiriesChange: number;
  topAgent?: {
    name: string;
    views: number;
    inquiries: number;
  };
  topProperty?: {
    title: string;
    views: number;
  };
  period: string;
}

// New message notification params
export interface NewMessageParams {
  recipientEmail: string;
  recipientName: string;
  senderName: string;
  senderAvatarUrl?: string;
  messagePreview: string;
  propertyTitle?: string;
  propertyAddress?: string;
  propertyCity?: string;
  propertyImageUrl?: string;
  conversationUrl: string;
}

export type MarketTrendLabel = 'rising' | 'stable' | 'declining';

/**
 * One city as it appears in the digest. A pure view model: the caller has
 * already decided this city is newsworthy and computed its numbers.
 */
export interface CityMarketDigestCity {
  city: string;
  country: string;
  /** Signed change in average price per m² over the digest period. */
  changePct: number;
  previousPricePerSqm: number;
  currentPricePerSqm: number;
  marketTrend: MarketTrendLabel;
  previousMarketTrend: MarketTrendLabel;
  trendChanged: boolean;
  rentalYieldPct?: number;
  daysOnMarket?: number;
  listingsCount?: number;
  /** True when the reader follows this city (saved search or home country). */
  isFollowed: boolean;
  exploreUrl: string;
  sourceName?: string;
}

export interface CityMarketDigestParams {
  email: string;
  userName: string;
  /** Human-readable comparison period, e.g. "1 Aug – 2 Sep 2026". */
  periodLabel: string;
  cities: CityMarketDigestCity[];
  exploreUrl: string;
}

/**
 * `sent` is the only outcome that delivered mail. The rest are deliberate
 * no-ops the caller reports rather than errors it retries.
 */
export type CityMarketDigestSendOutcome = 'sent' | 'unsubscribed' | 'empty' | 'invalid';
