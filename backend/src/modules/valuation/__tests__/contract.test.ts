/**
 * Contract tests: the V2 routers mounted the way server.ts mounts them,
 * against the in-memory MongoDB.
 */
import express from 'express';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import request from 'supertest';
import { createMockUser } from '../../../__tests__/setup';
import User from '../../users/infrastructure/models/User';
import Agent from '../../agencies/infrastructure/models/Agent';
import Agency from '../../agencies/infrastructure/models/Agency';
import { valuationAdminRouter } from '..';
import { valuationV2Router, sellerRequestRouter, referralRouter } from '../module';
import MarketTransaction from '../infrastructure/models/MarketTransaction';
import ReferralParticipant from '../infrastructure/models/ReferralParticipant';
import AgentReferral from '../infrastructure/models/AgentReferral';
import ValuationMarketConfig from '../infrastructure/models/ValuationMarketConfig';
import { CONSENT_VERSION } from '../domain/consent';
import { DEFAULT_AGREEMENT_VERSION } from '../application/marketSettings';
import { protect } from '../../../middleware/auth';
import { checkAdminRole } from '../../../middleware/adminAuth';

const app = express();
app.use(express.json());
app.use('/api/valuations/v2', valuationV2Router);
app.use('/api/seller-requests', sellerRequestRouter);
app.use('/api/referrals', referralRouter);
app.use('/api/admin', protect, checkAdminRole, valuationAdminRouter);

const FLAGS = { VALUATION_V2_ENABLED: 'true', AGENT_MATCHING_ENABLED: 'true', SELLER_REFERRALS_ENABLED: 'true' };
const token = (id: unknown) => `Bearer ${jwt.sign({ id: String(id) }, process.env.JWT_SECRET || 'test-jwt-secret', { expiresIn: '1h' })}`;
let seq = 0;
const makeUser = (over: Record<string, unknown> = {}) => User.create(createMockUser({ email: `u${(seq += 1)}-${Date.now()}@example.com`, ...over }));

const SKOPJE = { lat: 41.998, lng: 21.425 };
const body = (over: Record<string, unknown> = {}) => ({
  location: { country: 'North Macedonia', city: 'Скопје', address: 'Ul. Test 1', ...SKOPJE, precision: 'exact' },
  propertyType: 'apartment',
  details: { areaSqm: 70, bedrooms: 2, floor: 3, totalFloors: 6, yearBuilt: 2010, condition: 'good', hasElevator: true },
  sellingIntent: 'considering',
  ...over,
});

async function seedSales(n: number, contributor: mongoose.Types.ObjectId) {
  for (let i = 0; i < n; i += 1) {
    await MarketTransaction.create({
      contributorUserId: contributor, propertyKey: `p${i}`, countryCode: 'MK', cityId: 'mk-skopje',
      lat: SKOPJE.lat + (i % 4) * 0.0005, lng: SKOPJE.lng + Math.floor(i / 4) * 0.0005, locationPrecision: 'street',
      propertyType: 'apartment', areaSqm: 68 + (i % 5), areaBasis: 'internal', floor: i + 1, yearBuilt: 2008 + (i % 4),
      salePriceMinor: (130_000 + i * 1_500) * 100, currency: 'EUR', eurRate: 1, eurRateDate: new Date('2026-06-01'),
      transactionDate: new Date('2026-06-01'), verificationMethod: 'notarial_deed', anonymizedUsePermitted: true,
      status: 'verified', category: 'VERIFIED_TRANSACTION',
    });
  }
}

const saved: Record<string, string | undefined> = {};
beforeAll(() => { for (const k of Object.keys(FLAGS)) saved[k] = process.env[k]; });
beforeEach(() => Object.assign(process.env, FLAGS));
afterAll(() => { for (const [k, v] of Object.entries(saved)) { if (v === undefined) delete process.env[k]; else process.env[k] = v; } });

describe('POST /api/valuations/v2', () => {
  it('is refused while the feature is off for the market', async () => {
    process.env.VALUATION_V2_ENABLED = 'false';
    const res = await request(app).post('/api/valuations/v2').send(body());
    expect(res.status).toBe(403);
    expect(res.body.code).toBe('FEATURE_DISABLED');
  });

  it('validates input on the server and names the field', async () => {
    const res = await request(app).post('/api/valuations/v2').send(body({ details: { bedrooms: 2 } }));
    expect(res.status).toBe(400);
    expect(res.body.field).toBe('areaSqm');
  });

  it('values from verified sales, and only the token holder can read an anonymous result', async () => {
    const u = await makeUser();
    await seedSales(12, u._id);
    const res = await request(app).post('/api/valuations/v2').send(body());
    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe('TRANSACTION_BASED_ESTIMATE');
    expect(res.body.data.estimate.value).toBeGreaterThan(120_000);
    expect(res.body.data.audit).toBeUndefined();
    expect(res.body.data.sellingIntent).toBe('considering');
    const id = res.body.data.id;
    expect((await request(app).get(`/api/valuations/v2/${id}`)).status).toBe(404);
    const other = await makeUser();
    expect((await request(app).get(`/api/valuations/v2/${id}`).set('Authorization', token(other._id))).status).toBe(404);
    const mine = await request(app).get(`/api/valuations/v2/${id}`).set('x-valuation-token', res.body.accessToken);
    expect(mine.status).toBe(200);
    expect(mine.body.data.address).toBe('Ul. Test 1');
  });

  it('returns no number where there is no evidence', async () => {
    const res = await request(app).post('/api/valuations/v2').send(body({ location: { country: 'MK', city: 'Resen', precision: 'city' } }));
    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe('INSUFFICIENT_DATA');
    expect(res.body.data.estimate).toBeNull();
  });

  it('accepts the legacy sqft field as square metres', async () => {
    const res = await request(app).post('/api/valuations/v2').send(body({ details: { sqft: 70 } }));
    expect(res.status).toBe(201);
    expect(res.body.data.areaSqm).toBe(70);
  });
});

describe('agent matching, seller requests and referrals', () => {
  async function setup() {
    // Seller referrals need the market's own opt-in as well as the global switch.
    await ValuationMarketConfig.create({ countryCode: 'MK', sellerReferralsEnabled: true });
    const seller = await makeUser();
    await seedSales(12, seller._id);
    const agentUser = await makeUser({ name: 'Ana Agent', role: 'agent' });
    const owner = await makeUser({ name: 'Agency Owner' });
    const agency = await Agency.create({ name: `A${Date.now()}`, slug: `mk/a-${Date.now()}`, email: `ag${Date.now()}@x.com`, phone: '+38970000000', city: 'Skopje', country: 'North Macedonia', ownerId: owner._id });
    const agent = await Agent.create({ userId: agentUser._id, agencyName: agency.name, agencyId: agency._id, agentId: `AG-${Date.now()}`, licenseVerified: true, isActive: true, serviceAreas: ['Skopje'], languages: ['English', 'Macedonian'] });
    await ReferralParticipant.create({ agentId: agent._id, userId: agentUser._id, agencyId: agency._id, agreementVersion: DEFAULT_AGREEMENT_VERSION, acceptedAt: new Date(), acceptedAttributionTerms: true, status: 'approved' });
    const v = await request(app).post('/api/valuations/v2').set('Authorization', token(seller._id)).send(body());
    return { seller, agentUser, agent, owner, agency, valuationId: v.body.data.id as string };
  }
  const consent = { shareProperty: true, shareContact: true, version: CONSENT_VERSION };
  const lead = (agentId: string) => ({ fullName: 'Seller Person', email: 'seller@example.com', contactMethod: 'email', contactTime: 'any', preferredLanguage: 'en', timeframe: 'within-6-months', agentIds: [agentId], consent });

  it('recommends the real local agent, and sends nothing until the seller asks', async () => {
    const { seller, agent, agentUser, valuationId } = await setup();
    const rec = await request(app).get(`/api/valuations/v2/${valuationId}/agents`).set('Authorization', token(seller._id));
    expect(rec.status).toBe(200);
    expect(rec.body.data.recommendations).toHaveLength(1);
    expect(rec.body.data.recommendations[0]).toMatchObject({ agentId: agent._id.toString(), consultationAvailable: true });
    expect(rec.body.data.sponsored).toEqual([]);
    expect(await AgentReferral.countDocuments()).toBe(0);
    const inbox = await request(app).get('/api/referrals/agent').set('Authorization', token(agentUser._id));
    expect(inbox.body.data).toEqual([]);
  });

  it('requires both sharing permissions, explicitly', async () => {
    const { seller, agent, valuationId } = await setup();
    const res = await request(app).post(`/api/valuations/v2/${valuationId}/seller-requests`).set('Authorization', token(seller._id)).set('Idempotency-Key', 'k-consent-1')
      .send({ ...lead(agent._id.toString()), consent: { shareProperty: true, version: CONSENT_VERSION } });
    expect(res.status).toBe(400);
    expect(res.body.field).toBe('shareContact');
  });

  it('hides contact details until acceptance, is idempotent, isolates tenants, and withdraws cleanly', async () => {
    const { seller, agent, agentUser, owner, agency, valuationId } = await setup();
    const send = () => request(app).post(`/api/valuations/v2/${valuationId}/seller-requests`).set('Authorization', token(seller._id)).set('Idempotency-Key', 'k-flow-1').send(lead(agent._id.toString()));
    const first = await send();
    expect(first.status).toBe(201);
    const again = await send();
    expect(again.status).toBe(200);
    expect(again.body.data.duplicate).toBe(true);
    expect(await AgentReferral.countDocuments()).toBe(1);

    const inbox = await request(app).get('/api/referrals/agent').set('Authorization', token(agentUser._id));
    const ref = inbox.body.data[0];
    expect(ref.status).toBe('SENT_TO_AGENT');
    expect(ref.contact).toBeNull();
    expect(ref.preview.approxAreaSqm).toBe(70);
    expect(JSON.stringify(ref)).not.toContain('seller@example.com');
    expect(JSON.stringify(ref)).not.toContain('Ul. Test 1');

    const stranger = await makeUser();
    expect((await request(app).get(`/api/referrals/${ref.id}`).set('Authorization', token(stranger._id))).status).toBe(404);
    expect((await request(app).get(`/api/referrals/agency/${agency._id}`).set('Authorization', token(stranger._id))).status).toBe(403);
    expect((await request(app).get(`/api/referrals/agency/${agency._id}`).set('Authorization', token(owner._id))).body.data).toHaveLength(1);

    const sellerAccept = await request(app).post(`/api/referrals/${ref.id}/transition`).set('Authorization', token(seller._id)).send({ to: 'ACCEPTED', idempotencyKey: 'seller-try-1' });
    expect(sellerAccept.status).toBe(403);

    const accept = () => request(app).post(`/api/referrals/${ref.id}/transition`).set('Authorization', token(agentUser._id)).send({ to: 'ACCEPTED', idempotencyKey: 'accept-0001' });
    const a1 = await accept();
    expect(a1.status).toBe(200);
    expect(a1.body.data.contact.email).toBe('seller@example.com');
    expect(a1.body.data.contact.exactAddress).toBeUndefined(); // not permitted
    expect(a1.body.data.terms.model).toBe('FREE'); // billing not approved
    const a2 = await accept();
    expect(a2.status).toBe(200);
    const stored = await AgentReferral.findById(ref.id);
    expect(stored!.history.filter((h) => h.to === 'ACCEPTED')).toHaveLength(1);

    const invoice = await request(app).post(`/api/referrals/${ref.id}/transition`).set('Authorization', token(agentUser._id)).send({ to: 'INVOICE_CREATED', idempotencyKey: 'inv-00001' });
    expect(invoice.status).toBe(409);

    const w = await request(app).post(`/api/seller-requests/${first.body.data.id}/withdraw`).set('Authorization', token(seller._id));
    expect(w.status).toBe(200);
    const after = await request(app).get(`/api/referrals/${ref.id}`).set('Authorization', token(agentUser._id));
    expect(after.body.data.status).toBe('CANCELLED');
    expect(after.body.data.contact).toBeNull();
  });

  it('an expired referral cannot be accepted', async () => {
    const { seller, agent, agentUser, valuationId } = await setup();
    await request(app).post(`/api/valuations/v2/${valuationId}/seller-requests`).set('Authorization', token(seller._id)).set('Idempotency-Key', 'k-exp-1').send(lead(agent._id.toString()));
    await AgentReferral.updateMany({}, { $set: { expiresAt: new Date(Date.now() - 1000) } });
    const ref = await AgentReferral.findOne();
    const res = await request(app).post(`/api/referrals/${ref!._id}/transition`).set('Authorization', token(agentUser._id)).send({ to: 'ACCEPTED', idempotencyKey: 'late-accept-1' });
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('EXPIRED');
  });

  it('an anonymous estimate can be claimed after sign-in with its token, and only with it', async () => {
    const { seller, agent } = await setup();
    const anon = await request(app).post('/api/valuations/v2').send(body());
    const id = anon.body.data.id as string;
    const without = await request(app).post(`/api/valuations/v2/${id}/seller-requests`).set('Authorization', token(seller._id)).set('Idempotency-Key', 'k-claim-0').send(lead(agent._id.toString()));
    expect(without.status).toBe(404);
    const ok = await request(app).post(`/api/valuations/v2/${id}/seller-requests`).set('Authorization', token(seller._id)).set('x-valuation-token', anon.body.accessToken)
      .set('Idempotency-Key', 'k-claim-1').send(lead(agent._id.toString()));
    expect(ok.status).toBe(201);
    const stranger = await makeUser();
    const other = await request(app).get(`/api/valuations/v2/${id}`).set('Authorization', token(stranger._id)).set('x-valuation-token', anon.body.accessToken);
    expect(other.status).toBe(404);
  });

  it('an unverified email cannot send a request', async () => {
    const { agent } = await setup();
    const unverified = await makeUser({ isEmailVerified: false });
    const v = await request(app).post('/api/valuations/v2').set('Authorization', token(unverified._id)).send(body());
    const res = await request(app).post(`/api/valuations/v2/${v.body.data.id}/seller-requests`).set('Authorization', token(unverified._id)).set('Idempotency-Key', 'k-unv-1').send(lead(agent._id.toString()));
    expect(res.status).toBe(403);
    expect(res.body.code).toBe('EMAIL_NOT_VERIFIED');
  });
});

describe('admin: valuation & referral intelligence', () => {
  it('is admin-only, reports unverified accuracy honestly, and refuses billing without legal approval', async () => {
    const user = await makeUser();
    expect((await request(app).get('/api/admin/valuation-intelligence/valuations').set('Authorization', token(user._id))).status).toBe(403);
    const admin = await makeUser({ role: 'admin' });
    const stats = await request(app).get('/api/admin/valuation-intelligence/valuations').set('Authorization', token(admin._id));
    expect(stats.status).toBe(200);
    expect(stats.body.data.accuracy.verified).toBe(false);
    const bt = await request(app).post('/api/admin/valuation-intelligence/backtest').set('Authorization', token(admin._id));
    expect(bt.body.data.verified).toBe(false);
    expect(bt.body.data.note).toMatch(/unverified/);
    const billing = await request(app).put('/api/admin/valuation-intelligence/markets/MK').set('Authorization', token(admin._id)).send({ referralBillingApproved: true });
    expect(billing.status).toBe(400);
    expect(billing.body.code).toBe('LEGAL_APPROVAL_REQUIRED');
  });

  it('a contributor cannot verify their own sale', async () => {
    const admin = await makeUser({ role: 'admin' });
    const tx = await MarketTransaction.create({
      contributorUserId: admin._id, propertyKey: 'x', countryCode: 'MK', lat: 41.99, lng: 21.42, propertyType: 'apartment', areaSqm: 60, areaBasis: 'internal',
      salePriceMinor: 10_000_000, currency: 'EUR', eurRate: 1, eurRateDate: new Date(), transactionDate: new Date(), verificationMethod: 'sale_contract', anonymizedUsePermitted: true,
    });
    const res = await request(app).put(`/api/admin/valuation-intelligence/transactions/${tx._id}`).set('Authorization', token(admin._id)).send({ decision: 'verified' });
    expect(res.status).toBe(403);
    expect(res.body.code).toBe('SELF_REVIEW');
  });
});
