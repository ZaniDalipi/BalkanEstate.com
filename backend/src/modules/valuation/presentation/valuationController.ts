import { handle } from '../../../shared/http/coded';
import * as valuations from '../application/valuationService';
import { recommendForValuation } from '../application/agentMatchingService';
import { trendForValuation } from '../application/marketTrendService';
import { createSellerRequest } from '../application/sellerRequestService';
import { marketSettings } from '../application/marketSettings';
import { resolveCountryCode, COUNTRY_CODES } from '../../../shared/places/places';
import { CONSENT_VERSION } from '../domain/consent';
import { currentUser, param, requester } from './requestContext';

export const getConfig = handle(async (req, res) => {
  const code = resolveCountryCode(String(req.query.country ?? ''));
  const codes = code ? [code] : COUNTRY_CODES;
  const markets = await Promise.all(codes.map(async (c) => ({ countryCode: c, ...(await marketSettings(c)).flags })));
  res.json({ success: true, data: { markets, consentVersion: CONSENT_VERSION } });
}, 'Failed to load valuation settings');

export const create = handle(async (req, res) => {
  const result = await valuations.createValuation(req.body, requester(req));
  res.status(201).json({ success: true, data: result.valuation, accessToken: result.accessToken });
}, 'Failed to create valuation');

export const get = handle(async (req, res) => {
  res.json({ success: true, data: await valuations.getValuation(param(req, 'id'), requester(req)) });
}, 'Failed to load valuation');

export const history = handle(async (req, res) => {
  const limit = Number(req.query.limit) || 25;
  res.json({ success: true, data: await valuations.listHistory(currentUser(req).id, limit) });
}, 'Failed to load valuation history');

export const recalculate = handle(async (req, res) => {
  const result = await valuations.recalculate(param(req, 'id'), req.body, requester(req));
  res.status(201).json({ success: true, data: result.valuation, accessToken: result.accessToken });
}, 'Failed to recalculate valuation');

export const feedback = handle(async (req, res) => {
  await valuations.submitFeedback(param(req, 'id'), req.body?.verdict, requester(req));
  res.json({ success: true });
}, 'Failed to save feedback');

export const alerts = handle(async (req, res) => {
  await valuations.subscribeAlert(param(req, 'id'), req.body?.kind, requester(req));
  res.json({ success: true });
}, 'Failed to save notification preference');

export const remove = handle(async (req, res) => {
  await valuations.deleteValuation(param(req, 'id'), requester(req));
  res.json({ success: true });
}, 'Failed to delete valuation');

export const agents = handle(async (req, res) => {
  const lang = typeof req.query.lang === 'string' ? req.query.lang.slice(0, 5) : null;
  res.json({ success: true, data: await recommendForValuation(param(req, 'id'), requester(req), lang) });
}, 'Failed to load recommendations');

export const trend = handle(async (req, res) => {
  res.json({ success: true, data: await trendForValuation(param(req, 'id'), requester(req)) });
}, 'Failed to load market trend');

export const sellerRequest = handle(async (req, res) => {
  const user = currentUser(req);
  const result = await createSellerRequest(param(req, 'id'), user.id, req.body, req.get('idempotency-key'), new Date(), requester(req).accessToken);
  res.status(result.duplicate ? 200 : 201).json({ success: true, data: result });
}, 'Failed to send consultation request');
