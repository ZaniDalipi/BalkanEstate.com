import { Router } from 'express';
import { logAdminAction } from '../../../middleware/adminAuth';
import { protect } from '../../../middleware/auth';
import { getRequests, postDecline, postGrant } from './requestDeskController';
import { getMyUsage, postRequest } from './usageController';

/** `/api/my-usage`: what the signed-in person used of each limit, and asking for more. */
export const myUsageRouter = Router();
myUsageRouter.get('/', protect, getMyUsage);
myUsageRouter.post('/requests', protect, postRequest);

/** Part of /api/admin: the router there checks who may come in. */
export const limitRequestAdminRouter = Router();
limitRequestAdminRouter.get('/limit-requests', logAdminAction('VIEW_LIMIT_REQUESTS'), getRequests);
limitRequestAdminRouter.post('/limit-requests/:id/grant', logAdminAction('GRANT_LIMIT_REQUEST'), postGrant);
limitRequestAdminRouter.post('/limit-requests/:id/decline', logAdminAction('DECLINE_LIMIT_REQUEST'), postDecline);
