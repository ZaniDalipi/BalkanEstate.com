import { AppError, handle } from '../../../shared/http';
import { heatmapSince, startOfRange } from '../application/heatmap';
import { recordVisitorEvent } from '../application/recordVisitorEvent';
import { readVisitorEvent } from '../domain/visitorEvent';

/** For any visitor who allowed statistics; the account is added when somebody is signed in. */
export const track = handle(async (req, res) => {
  const event = readVisitorEvent(req.body);
  if (event.ok === false) throw AppError.badRequest('INVALID_EVENT', event.error);
  await recordVisitorEvent(event.value, { userId: req.user?._id, userAgent: req.get('user-agent') });
  res.status(201).json({ success: true });
}, 'Failed to track event');

export const heatmap = handle(async (req, res) => {
  const { dateRange = 'week' } = req.query;
  res.json({ ...(await heatmapSince(startOfRange(dateRange))), dateRange });
}, 'Failed to fetch heatmap data');
