import { handle } from '../../../shared/http/coded';
import * as admin from '../application/adminService';
import { runBacktest } from '../application/backtestService';
import { setParticipantStatus } from '../application/participationService';
import { reviewTransaction } from '../application/transactionService';
import { applyTransition } from '../application/referralService';
import { currentUser, param } from './requestContext';

export const valuationStats = handle(async (_req, res) => { res.json({ success: true, data: await admin.valuationAnalytics() }); }, 'Failed to load valuation analytics');
export const referralStats = handle(async (_req, res) => { res.json({ success: true, data: await admin.referralAnalytics() }); }, 'Failed to load referral analytics');
export const markets = handle(async (_req, res) => { res.json({ success: true, data: await admin.listMarketConfigs() }); }, 'Failed to load markets');
export const updateMarket = handle(async (req, res) => {
  res.json({ success: true, data: await admin.updateMarketConfig(currentUser(req).id, param(req, 'country'), req.body ?? {}) });
}, 'Failed to update market');
export const pricing = handle(async (_req, res) => { res.json({ success: true, data: await admin.listPricingRules() }); }, 'Failed to load pricing');
export const savePricing = handle(async (req, res) => {
  res.json({ success: true, data: await admin.savePricingRule(currentUser(req).id, req.params.id ? param(req, 'id') : undefined, req.body ?? {}) });
}, 'Failed to save pricing rule');
export const participants = handle(async (req, res) => {
  res.json({ success: true, data: await admin.listParticipants(typeof req.query.status === 'string' ? req.query.status : undefined) });
}, 'Failed to load participants');
export const participantStatus = handle(async (req, res) => {
  res.json({ success: true, data: await setParticipantStatus(currentUser(req).id, param(req, 'id'), req.body?.status, req.body?.reason) });
}, 'Failed to update participant');
export const transactions = handle(async (req, res) => {
  res.json({ success: true, data: await admin.listTransactions(typeof req.query.status === 'string' ? req.query.status : 'pending') });
}, 'Failed to load transactions');
export const review = handle(async (req, res) => {
  res.json({ success: true, data: await reviewTransaction(currentUser(req).id, param(req, 'id'), req.body?.decision, req.body?.note, req.body?.category) });
}, 'Failed to review transaction');
export const disputes = handle(async (_req, res) => { res.json({ success: true, data: await admin.listDisputes() }); }, 'Failed to load disputes');
export const moveReferral = handle(async (req, res) => {
  const { to, idempotencyKey, ...payload } = req.body ?? {};
  res.json({ success: true, data: await applyTransition(currentUser(req), param(req, 'id'), to, idempotencyKey, payload) });
}, 'Failed to update referral');
export const auditLog = handle(async (req, res) => {
  res.json({ success: true, data: await admin.listAuditLog(typeof req.query.entityId === 'string' ? req.query.entityId : undefined) });
}, 'Failed to load audit log');
export const valuationAudit = handle(async (req, res) => { res.json({ success: true, data: await admin.valuationAudit(param(req, 'id')) }); }, 'Failed to load audit');
export const backtest = handle(async (_req, res) => { res.json({ success: true, data: await runBacktest() }); }, 'Failed to run backtest');
