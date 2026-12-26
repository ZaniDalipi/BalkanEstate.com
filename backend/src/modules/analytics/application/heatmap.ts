import type { PipelineStage } from 'mongoose';
import Analytics from '../../../models/Analytics';
import SubscriptionEvent from '../../../models/SubscriptionEvent';

const DAY = 24 * 60 * 60 * 1000;
const TOP = 20;
const TOP_FLOWS = 10;
const FLOW_STEPS = 5;
/** The page with the plans, also under its older address. */
const PRICING_PAGES = ['/subscribe', '/pricing'];

export const startOfRange = (range: unknown, now = new Date()): Date => {
  if (range === 'today') return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return new Date(now.getTime() - (range === 'month' ? 30 : 7) * DAY);
};

const topPages = (since: Date) => Analytics.aggregate<{ path: string; views: number; uniqueVisitors: number }>([
  { $match: { eventType: 'page_view', timestamp: { $gte: since }, pagePath: { $ne: null } } },
  { $group: { _id: { path: '$pagePath', visitor: { $ifNull: ['$sessionId', '$userId'] } }, views: { $sum: 1 } } },
  { $group: { _id: '$_id.path', views: { $sum: '$views' }, uniqueVisitors: { $sum: 1 } } },
  { $sort: { views: -1, _id: 1 } },
  { $limit: TOP },
  { $project: { _id: 0, path: '$_id', views: 1, uniqueVisitors: 1 } },
]);

const topButtons = (since: Date) => Analytics.aggregate<{ button: string; page: string; clicks: number }>([
  { $match: { eventType: 'button_click', timestamp: { $gte: since }, label: { $ne: null } } },
  { $group: { _id: { button: '$label', page: '$pagePath' }, clicks: { $sum: 1 } } },
  { $sort: { clicks: -1, _id: 1 } },
  { $limit: TOP },
  { $project: { _id: 0, button: '$_id.button', page: '$_id.page', clicks: 1 } },
]);

/** The first pages of each visit, joined with arrows. */
const joined: PipelineStage.Project = {
  $project: {
    flow: {
      $reduce: {
        input: { $slice: ['$pages', FLOW_STEPS] },
        initialValue: '',
        in: { $cond: [{ $eq: ['$$value', ''] }, '$$this', { $concat: ['$$value', ' → ', '$$this'] }] },
      },
    },
  },
};

const commonFlows = (since: Date) => Analytics.aggregate<{ flow: string; count: number }>([
  { $match: { eventType: 'page_view', timestamp: { $gte: since }, sessionId: { $ne: null }, label: { $ne: null } } },
  { $sort: { sessionId: 1, timestamp: 1 } },
  { $group: { _id: '$sessionId', pages: { $push: '$label' } } },
  joined,
  { $group: { _id: '$flow', count: { $sum: 1 } } },
  { $sort: { count: -1, _id: 1 } },
  { $limit: TOP_FLOWS },
  { $project: { _id: 0, flow: '$_id', count: 1 } },
]);

const devices = async (since: Date): Promise<Record<string, number>> => {
  const rows = await Analytics.aggregate<{ _id: string; count: number }>([
    { $match: { eventType: 'page_view', timestamp: { $gte: since }, deviceType: { $ne: null } } },
    { $group: { _id: '$deviceType', count: { $sum: 1 } } },
  ]);
  return Object.fromEntries(rows.map(({ _id, count }) => [_id, count]));
};

const subscriptionFunnel = async (since: Date) => {
  const count = (eventType: string, more = {}) => Analytics.countDocuments({ eventType, timestamp: { $gte: since }, ...more });
  const [pricingPageViews, subscribeButtonClicks, modalOpened, checkoutStarted, completed] = await Promise.all([
    count('page_view', { pagePath: { $in: PRICING_PAGES } }),
    count('subscription_button_click'),
    count('subscription_modal_opened'),
    count('subscription_checkout_started'),
    SubscriptionEvent.countDocuments({ eventType: 'subscription_purchased', eventDate: { $gte: since } }),
  ]);
  return { pricingPageViews, subscribeButtonClicks, modalOpened, checkoutStarted, completed };
};

/** What visitors looked at and used since then, and how far they came towards a plan. */
export const heatmapSince = async (since: Date) => {
  const [pageViews, buttonClicks, userFlows, deviceBreakdown, funnel] = await Promise.all([
    topPages(since), topButtons(since), commonFlows(since), devices(since), subscriptionFunnel(since),
  ]);
  return { pageViews, buttonClicks, userFlows, deviceBreakdown, subscriptionFunnel: funnel };
};
