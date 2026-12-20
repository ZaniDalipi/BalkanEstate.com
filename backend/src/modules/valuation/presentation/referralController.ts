import { handle } from '../../../shared/http/coded';
import * as referrals from '../application/referralService';
import * as sellers from '../application/sellerRequestService';
import * as participation from '../application/participationService';
import * as transactions from '../application/transactionService';
import { currentUser, param } from './requestContext';

export const mySellerRequests = handle(async (req, res) => {
  res.json({ success: true, data: await sellers.listMySellerRequests(currentUser(req).id) });
}, 'Failed to load your requests');

export const withdraw = handle(async (req, res) => {
  await sellers.withdrawSellerRequest(param(req, 'id'), currentUser(req).id);
  res.json({ success: true });
}, 'Failed to withdraw request');

export const agentInbox = handle(async (req, res) => {
  res.json({ success: true, data: await referrals.listForAgent(currentUser(req).id) });
}, 'Failed to load seller opportunities');

export const agencyInbox = handle(async (req, res) => {
  res.json({ success: true, data: await referrals.listForAgency(currentUser(req), param(req, 'agencyId')) });
}, 'Failed to load seller opportunities');

export const getOne = handle(async (req, res) => {
  res.json({ success: true, data: await referrals.getReferral(currentUser(req), param(req, 'id')) });
}, 'Failed to load referral');

export const move = handle(async (req, res) => {
  const { to, idempotencyKey, ...payload } = req.body ?? {};
  res.json({ success: true, data: await referrals.applyTransition(currentUser(req), param(req, 'id'), to, idempotencyKey ?? req.get('idempotency-key'), payload) });
}, 'Failed to update referral');

export const assign = handle(async (req, res) => {
  await referrals.assignReferral(currentUser(req), param(req, 'id'), req.body?.agentId);
  res.json({ success: true });
}, 'Failed to assign referral');

export const claim = handle(async (req, res) => {
  await referrals.claimPreExistingClient(currentUser(req), param(req, 'id'), req.body?.note);
  res.json({ success: true });
}, 'Failed to record claim');

export const draft = handle(async (req, res) => {
  res.json({ success: true, data: await referrals.listingDraft(currentUser(req), param(req, 'id')) });
}, 'Failed to prepare listing draft');

export const getParticipation = handle(async (req, res) => {
  res.json({ success: true, data: await participation.myParticipation(currentUser(req).id) });
}, 'Failed to load participation');

export const join = handle(async (req, res) => {
  res.json({ success: true, data: await participation.joinProgramme(currentUser(req).id, req.body ?? {}) });
}, 'Failed to join programme');

export const leave = handle(async (req, res) => {
  await participation.optOut(currentUser(req).id);
  res.json({ success: true });
}, 'Failed to leave programme');

export const contribute = handle(async (req, res) => {
  res.status(201).json({ success: true, data: await transactions.contributeTransaction(currentUser(req).id, req.body) });
}, 'Failed to save sale');

export const myContributions = handle(async (req, res) => {
  res.json({ success: true, data: await transactions.myContributions(currentUser(req).id) });
}, 'Failed to load contributions');
