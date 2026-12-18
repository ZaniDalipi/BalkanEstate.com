/**
 * Routers for Valuation V2, seller requests, referrals and the admin section.
 * Mount points (server.ts / adminRoutes.ts):
 *   /api/valuations/v2   valuationV2Router   (before the V1 router)
 *   /api/seller-requests sellerRequestRouter
 *   /api/referrals       referralRouter
 *   /api/admin/valuation-intelligence  valuationAdminRouter (after protect + checkAdminRole)
 */

import express, { type Request } from 'express';
import { ipKeyGenerator, rateLimit } from 'express-rate-limit';
import { optionalAuth, protect } from '../../../middleware/auth';
import * as v from './valuationController';
import * as r from './referralController';
import * as a from './adminController';

const isTest = process.env.NODE_ENV === 'test';
const perCaller = (windowMs: number, max: number) => rateLimit({
  windowMs, max, standardHeaders: true, legacyHeaders: false, skip: () => isTest,
  // Per account when signed in, per IP otherwise: anonymous visitors do not share one bucket.
  keyGenerator: (req: Request) => (req.user?._id ? `u:${req.user._id.toString()}` : `ip:${ipKeyGenerator(req.ip ?? '')}`),
  message: { success: false, code: 'RATE_LIMITED', message: 'Too many requests. Please try again later.' },
});
const valuationLimit = perCaller(60 * 60 * 1000, 30);
const writeLimit = perCaller(15 * 60 * 1000, 20);

export const valuationV2Router = express.Router();
valuationV2Router.get('/config', v.getConfig);
valuationV2Router.post('/', optionalAuth, valuationLimit, v.create);
valuationV2Router.get('/history', protect, v.history);
valuationV2Router.get('/:id', optionalAuth, v.get);
valuationV2Router.delete('/:id', optionalAuth, v.remove);
valuationV2Router.post('/:id/recalculate', optionalAuth, valuationLimit, v.recalculate);
valuationV2Router.post('/:id/feedback', optionalAuth, writeLimit, v.feedback);
valuationV2Router.post('/:id/alerts', protect, writeLimit, v.alerts);
valuationV2Router.get('/:id/agents', optionalAuth, v.agents);
valuationV2Router.get('/:id/trend', optionalAuth, v.trend);
valuationV2Router.post('/:id/seller-requests', protect, writeLimit, v.sellerRequest);

export const sellerRequestRouter = express.Router();
sellerRequestRouter.use(protect);
sellerRequestRouter.get('/mine', r.mySellerRequests);
sellerRequestRouter.post('/:id/withdraw', writeLimit, r.withdraw);

export const referralRouter = express.Router();
referralRouter.use(protect);
referralRouter.get('/agent', r.agentInbox);
referralRouter.get('/participation', r.getParticipation);
referralRouter.post('/participation', writeLimit, r.join);
referralRouter.post('/participation/opt-out', writeLimit, r.leave);
referralRouter.get('/transactions', r.myContributions);
referralRouter.post('/transactions', writeLimit, r.contribute);
referralRouter.get('/agency/:agencyId', r.agencyInbox);
referralRouter.get('/:id', r.getOne);
referralRouter.post('/:id/transition', writeLimit, r.move);
referralRouter.post('/:id/assign', writeLimit, r.assign);
referralRouter.post('/:id/claim', writeLimit, r.claim);
referralRouter.get('/:id/listing-draft', r.draft);

export const valuationAdminRouter = express.Router();
valuationAdminRouter.get('/valuation-intelligence/valuations', a.valuationStats);
valuationAdminRouter.get('/valuation-intelligence/valuations/:id/audit', a.valuationAudit);
valuationAdminRouter.get('/valuation-intelligence/referrals', a.referralStats);
valuationAdminRouter.get('/valuation-intelligence/markets', a.markets);
valuationAdminRouter.put('/valuation-intelligence/markets/:country', a.updateMarket);
valuationAdminRouter.get('/valuation-intelligence/pricing', a.pricing);
valuationAdminRouter.post('/valuation-intelligence/pricing', a.savePricing);
valuationAdminRouter.put('/valuation-intelligence/pricing/:id', a.savePricing);
valuationAdminRouter.get('/valuation-intelligence/participants', a.participants);
valuationAdminRouter.put('/valuation-intelligence/participants/:id', a.participantStatus);
valuationAdminRouter.get('/valuation-intelligence/transactions', a.transactions);
valuationAdminRouter.put('/valuation-intelligence/transactions/:id', a.review);
valuationAdminRouter.get('/valuation-intelligence/disputes', a.disputes);
valuationAdminRouter.post('/valuation-intelligence/referrals/:id/transition', a.moveReferral);
valuationAdminRouter.get('/valuation-intelligence/audit', a.auditLog);
valuationAdminRouter.post('/valuation-intelligence/backtest', a.backtest);
