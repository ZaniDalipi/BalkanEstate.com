import Analytics from '../../../models/Analytics';
import { deviceOf } from '../domain/device';
import type { VisitorEvent } from '../domain/visitorEvent';

const MAX_USER_AGENT = 300;

/** Keeps the event for the 90 days the collection holds. The address of the visitor is not needed, so it is not kept. */
export const recordVisitorEvent = async (event: VisitorEvent, visitor: { userId?: unknown; userAgent?: string }): Promise<void> => {
  const userAgent = visitor.userAgent?.slice(0, MAX_USER_AGENT);
  await Analytics.create({ ...event, ...deviceOf(userAgent), userAgent, userId: visitor.userId, timestamp: new Date() });
};
