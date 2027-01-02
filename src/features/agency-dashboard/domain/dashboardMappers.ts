/**
 * The dashboard's answers as the screens read them. The server's field names
 * differ from the screens' (and older answers used other ones), so each
 * mapper accepts both and fills what is missing.
 */
import type {
  AgentComparison, AnalyticsData, DashboardAgent, DashboardInquiry, DashboardProperty, OverviewData,
  PaginatedResponse, TeamFeedItem, TeamNote, TimeSeriesPoint,
} from './dashboardTypes';

type Raw = Record<string, unknown>;

/** A list the server sent bare or under `key` (anything else: none). */
export const listIn = (raw: Raw, key: string): Raw[] => {
  const list = raw[key] ?? raw;
  return Array.isArray(list) ? (list as Raw[]) : [];
};

export const toOverview = (raw: Raw): OverviewData => ({
  activeListings: (raw.activeListings as number) ?? 0,
  totalAgents: (raw.totalAgents as number) ?? 0,
  inquiriesThisMonth: (raw.inquiriesThisMonth as number) ?? 0,
  totalViews: (raw.totalPropertyViews as number) ?? (raw.totalViews as number) ?? 0,
  conversionRate: (raw.conversionRate as number) ?? 0,
  canManage: raw.canManage === true,
  subscriptionStatus: ((raw.subscription as Raw)?.status as OverviewData['subscriptionStatus']) ?? 'none',
  recentInquiries: ((raw.recentInquiries as DashboardInquiry[]) ?? []),
  topProperties: ((raw.topProperties as DashboardProperty[]) ?? []),
  viewsTrend: ((raw.viewsTrend as TimeSeriesPoint[]) ?? []),
  inquiriesTrend: ((raw.inquiriesTrend as TimeSeriesPoint[]) ?? []),
});

export const agentStatus = (isActive: unknown, status?: string): DashboardAgent['status'] => {
  if (status === 'active' || status === 'inactive' || status === 'pending') return status;
  if (isActive === false) return 'inactive';
  return 'active';
};

export const toAgent = (a: Raw): DashboardAgent => ({
  userId: String(a.id ?? a._id ?? a.userId ?? ''),
  name: (a.name as string) ?? '',
  avatar: (a.avatarUrl as string) ?? (a.avatar as string) ?? null,
  avatarOptions: (a.avatarOptions as string) ?? undefined,
  gender: (a.gender as DashboardAgent['gender']) ?? undefined,
  activeListings: (a.listingsCount as number) ?? (a.activeListings as number) ?? 0,
  inquiriesHandled: ((a.stats as Raw)?.inquiriesHandled as number) ?? (a.inquiriesHandled as number) ?? 0,
  avgResponseTime: (a.avgResponseTime as string) ?? '-',
  joinedAt: (a.joinedAt as string) ?? '',
  status: agentStatus(a.isActive, a.status as string),
  couponCode: (a.couponCode as string) ?? undefined,
});

export const toProperty = (p: Raw): DashboardProperty => ({
  id: String(p._id ?? p.id ?? ''),
  title: (p.title as string) ?? '',
  image: (p.imageUrl as string) ?? (p.image as string) ?? '',
  price: (p.price as number) ?? 0,
  status: (p.status as DashboardProperty['status']) ?? 'draft',
  assignedAgent: (p.createdByName as string) ?? (p.assignedAgent as string) ?? '',
  views: (p.views as number) ?? 0,
  inquiries: (p.inquiries as number) ?? 0,
  listedAt: (p.createdAt as string) ?? (p.listedAt as string) ?? '',
  propertyType: (p.listingType as DashboardProperty['propertyType']) ?? (p.propertyType as DashboardProperty['propertyType']) ?? 'other',
});

/** The server's inquiry states (new, read, replied…) as the dashboard shows them. */
export const inquiryStatus = (status: string | undefined, readAt: unknown, repliedAt: unknown): DashboardInquiry['status'] => {
  if (status === 'new' || status === 'in-progress' || status === 'responded' || status === 'closed') return status;
  if (status === 'replied' || repliedAt) return 'responded';
  if (status === 'read' || readAt) return 'in-progress';
  return 'new';
};

export const toInquiry = (i: Raw): DashboardInquiry => ({
  id: String(i._id ?? i.id ?? ''),
  propertyTitle: (i.propertyTitle as string) ?? '',
  buyerName: (i.buyerName as string) ?? '',
  message: (i.message as string) ?? (i.subject as string) ?? '',
  date: (i.createdAt as string) ?? (i.date as string) ?? '',
  status: inquiryStatus(i.status as string, i.readAt, i.repliedAt),
  assignedAgentName: (i.recipientName as string) ?? (i.assignedAgentName as string) ?? '',
  agentId: String(i.recipientId ?? i.agentId ?? ''),
});

/** A page of items (`key`, else `items`), defaulting to page 1 of 20. */
export const toPage = <T>(raw: Raw, key: string, map: (item: Raw) => T): PaginatedResponse<T> => {
  const items = (raw[key] ?? raw.items ?? []) as Raw[];
  return {
    items: Array.isArray(items) ? items.map(map) : [],
    total: (raw.total as number) ?? 0,
    page: (raw.page as number) ?? 1,
    limit: (raw.limit as number) ?? 20,
  };
};

/** The server sends `inquiryTrend` as `{ _id, count }`; the charts read `{ date, value }`. */
export const toAnalytics = (raw: Raw): AnalyticsData => {
  const inquiryTrend = (raw.inquiryTrend ?? []) as Array<{ _id: string; count: number }>;
  return {
    viewsOverTime: (raw.viewsOverTime ?? []) as TimeSeriesPoint[],
    inquiriesOverTime: inquiryTrend.map(point => ({
      date: point._id ?? (point as unknown as TimeSeriesPoint).date ?? '',
      value: point.count ?? (point as unknown as TimeSeriesPoint).value ?? 0,
    })),
    agentComparison: (raw.agentComparison ?? []) as AgentComparison[],
    topProperties: ((raw.topProperties ?? []) as Raw[]).map(toProperty),
  };
};

const FEED_TYPES: Record<string, TeamFeedItem['type']> = {
  agent_joined_agency: 'agent_joined',
  new_inquiry: 'inquiry_received',
  listing_milestone: 'listing_added',
  listing_trending: 'listing_added',
  promotion_success: 'property_sold',
  agency_coupon_redeemed: 'note_added',
};

export const feedType = (type: string): TeamFeedItem['type'] => FEED_TYPES[type] ?? 'note_added';

/** A team-feed entry (a notification). */
export const toFeedItem = (item: Raw): TeamFeedItem => {
  const data = (item.data ?? {}) as Raw;
  return {
    id: String(item._id ?? item.id ?? ''),
    type: feedType(item.type as string),
    agentName: (data.authorName as string) ?? (item.title as string) ?? '',
    description: (item.message as string) ?? (item.description as string) ?? '',
    timestamp: (item.createdAt as string) ?? (item.timestamp as string) ?? '',
    propertyTitle: (data.propertyTitle as string) ?? undefined,
  };
};

export const toTeamNote = (note: Raw): TeamNote => {
  const data = (note.data ?? {}) as Raw;
  const user = (note.userId ?? {}) as Raw;
  return {
    id: String(note._id ?? note.id ?? ''),
    content: (note.message as string) ?? (note.content as string) ?? '',
    authorName: (data.authorName as string) ?? (user.name as string) ?? '',
    createdAt: (note.createdAt as string) ?? '',
    propertyId: (data.propertyId as string) ?? undefined,
    type: (data.noteType as TeamNote['type']) ?? 'general',
  };
};

/** A new note as the server takes it (`{ title, message }`). */
export const teamNoteBody = (note: { content: string; type: TeamNote['type'] }) => ({
  title: note.type === 'general' ? 'Team Note' : `${note.type} Note`,
  message: note.content,
});

/** The note the server answered with; what it left out comes from what was sent. */
export const toCreatedNote = (
  result: Raw,
  sent: { content: string; propertyId?: string; type: TeamNote['type'] },
  now: () => string = () => new Date().toISOString(),
): TeamNote => {
  const returned = (result.note ?? result) as Raw;
  const data = (returned.data ?? {}) as Raw;
  return {
    id: String(returned._id ?? returned.id ?? ''),
    content: (returned.message as string) ?? sent.content,
    authorName: (data.authorName as string) ?? '',
    createdAt: (returned.createdAt as string) ?? now(),
    propertyId: sent.propertyId,
    type: sent.type,
  };
};
