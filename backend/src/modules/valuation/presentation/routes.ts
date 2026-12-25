/**
 * Routers for Valuation V2, seller requests, referrals and the admin section.
 * Mount points (server.ts / adminRoutes.ts):
 *   /api/valuations/v2   valuationV2Router   (before the V1 router)
 *   /api/seller-requests sellerRequestRouter
 *   /api/referrals       referralRouter
 *   /api/admin/valuation-intelligence  valuationAdminRouter (after protect + checkAdminRole)
 */

import express from 'express';
import { limiterFor } from '../../../infrastructure/rateLimiting';
import { optionalAuth, protect } from '../../../middleware/auth';
import * as v from './valuationController';
import * as r from './referralController';
import * as a from './adminController';

export const valuationV2Router = express.Router();
valuationV2Router.get('/config', v.getConfig);
valuationV2Router.post('/', optionalAuth, limiterFor('valuation'), v.create);
valuationV2Router.get('/history', protect, v.history);
valuationV2Router.get('/:id', optionalAuth, v.get);
valuationV2Router.delete('/:id', optionalAuth, v.remove);
valuationV2Router.post('/:id/recalculate', optionalAuth, limiterFor('valuation'), v.recalculate);
valuationV2Router.post('/:id/feedback', optionalAuth, limiterFor('valuationWrite'), v.feedback);
valuationV2Router.post('/:id/alerts', protect, limiterFor('valuationWrite'), v.alerts);
valuationV2Router.get('/:id/agents', optionalAuth, v.agents);
valuationV2Router.get('/:id/trend', optionalAuth, v.trend);
valuationV2Router.post('/:id/seller-requests', protect, limiterFor('valuationWrite'), v.sellerRequest);

export const sellerRequestRouter = express.Router();
sellerRequestRouter.use(protect);
sellerRequestRouter.get('/mine', r.mySellerRequests);
sellerRequestRouter.post('/:id/withdraw', limiterFor('valuationWrite'), r.withdraw);

export const referralRouter = express.Router();
referralRouter.use(protect);
referralRouter.get('/agent', r.agentInbox);
referralRouter.get('/participation', r.getParticipation);
referralRouter.post('/participation', limiterFor('valuationWrite'), r.join);
referralRouter.post('/participation/opt-out', limiterFor('valuationWrite'), r.leave);
referralRouter.get('/transactions', r.myContributions);
referralRouter.post('/transactions', limiterFor('valuationWrite'), r.contribute);
referralRouter.get('/agency/:agencyId', r.agencyInbox);
referralRouter.get('/:id', r.getOne);
referralRouter.post('/:id/transition', limiterFor('valuationWrite'), r.move);
referralRouter.post('/:id/assign', limiterFor('valuationWrite'), r.assign);
referralRouter.post('/:id/claim', limiterFor('valuationWrite'), r.claim);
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
