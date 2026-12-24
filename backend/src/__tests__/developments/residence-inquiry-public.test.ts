/**
 * POST /api/developments/:slug/inquiries — inquiries about the whole residence
 * from the contact section of its page. The email service is mocked.
 */
import request from 'supertest';
import Inquiry from '../../modules/messaging/infrastructure/models/Inquiry';
import Development from '../../modules/residences/infrastructure/models/Development';
import { normalizeBedrooms, residenceInquirySubject } from '../../modules/residences/application/residenceInquiryService';
import { buildApp, setupDevelopment } from './helpers/explorerHarness';

jest.mock('../../modules/notifications/infrastructure/emailService', () => ({
  sendAgentInquiry: jest.fn(async () => undefined),
}));
// eslint-disable-next-line @typescript-eslint/no-var-requires
const email = require('../../modules/notifications/infrastructure/emailService');

const app = buildApp();
const url = (slug: string) => `/api/developments/${slug}/inquiries`;
const valid = { name: 'Ana Buyer', email: 'ana@example.com', phone: '+389 70 000 000', message: 'Please send me the price list.' };
const flush = () => new Promise((r) => setTimeout(r, 100));

describe('residence inquiries', () => {
  beforeEach(() => email.sendAgentInquiry.mockReset().mockResolvedValue(undefined));

  it('saves a development inquiry for the owner, with the type asked about, and emails them', async () => {
    const t = await setupDevelopment({ published: true });
    const res = await request(app).post(url(t.dev.slug)).send({ ...valid, bedrooms: 2 });
    expect(res.status).toBe(201);

    const saved = await Inquiry.findOne({ type: 'development' }).lean();
    expect(String(saved!.developmentId)).toBe(String(t.devId));
    expect(String(saved!.recipientId)).toBe(String(t.owner._id));
    expect(saved!.unitId).toBeUndefined();
    expect(saved!.propertyTitle).toBe(`${t.dev.name} — 2-bedroom inquiry`);

    await flush();
    expect(email.sendAgentInquiry).toHaveBeenCalledTimes(1);
    expect(email.sendAgentInquiry.mock.calls[0][0]).toMatchObject({ agentEmail: t.owner.email, buyerEmail: 'ana@example.com' });
  });

  it('never fails on an email error', async () => {
    email.sendAgentInquiry.mockRejectedValue(new Error('SMTP down'));
    const t = await setupDevelopment({ published: true });
    expect((await request(app).post(url(t.dev.slug)).send(valid)).status).toBe(201);
    await flush();
    expect(await Inquiry.countDocuments({ type: 'development' })).toBe(1);
  });

  it('403 inquiries_disabled when the residence turned inquiries off', async () => {
    const t = await setupDevelopment({ published: true });
    await Development.updateOne({ _id: t.devId }, { $set: { allowUnitInquiries: false } });
    const res = await request(app).post(url(t.dev.slug)).send(valid);
    expect(res.status).toBe(403);
    expect(res.body.code).toBe('inquiries_disabled');
  });

  it('404 for a draft residence', async () => {
    const draft = await setupDevelopment();
    const res = await request(app).post(url(draft.dev.slug)).send(valid);
    expect(res.status).toBe(404);
    expect(res.body.code).toBe('RESIDENCE_NOT_FOUND');
  });

  it('refuses bad input with a code and the field it belongs to, saving nothing', async () => {
    const t = await setupDevelopment({ published: true });
    const cases: Array<[Record<string, unknown>, string, string]> = [
      [{ ...valid, email: 'nope' }, 'email', 'EMAIL_INVALID'],
      [{ ...valid, phone: '1'.repeat(41) }, 'phone', 'PHONE_INVALID'],
      [{ ...valid, message: 'short' }, 'message', 'FIELD_INVALID'],
      [{ ...valid, bedrooms: 2.5 }, 'bedrooms', 'FIELD_RANGE'],
      [{ ...valid, bedrooms: 11 }, 'bedrooms', 'FIELD_RANGE'],
    ];
    for (const [body, field, code] of cases) {
      // eslint-disable-next-line no-await-in-loop
      const res = await request(app).post(url(t.dev.slug)).send(body);
      expect(res.status).toBe(400);
      expect(res.body.code).toBe(code);
      expect(res.body.details?.field).toBe(field);
    }
    expect(await Inquiry.countDocuments({})).toBe(0);
  });
});

describe('residence inquiry helpers', () => {
  it('normalizeBedrooms keeps 0–10 and leaves an empty choice out', () => {
    expect(normalizeBedrooms('')).toBeUndefined();
    expect(normalizeBedrooms(0)).toBe(0);
    expect(normalizeBedrooms('3')).toBe(3);
    expect(() => normalizeBedrooms(-1)).toThrow();
  });

  it('names the inquiry after the type asked about', () => {
    expect(residenceInquirySubject('Vardar', 0)).toBe('Vardar — Studio inquiry');
    expect(residenceInquirySubject('Vardar')).toBe('Vardar — General inquiry');
  });
});
