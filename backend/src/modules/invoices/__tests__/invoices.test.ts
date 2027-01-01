import { useReplicaSet } from '../../../__tests__/helpers/replicaSet';
import express from 'express';
import request from 'supertest';
import { signInAs, type Person } from '../../../__tests__/security/helpers';
import { protect } from '../../../middleware/auth';
import DiscountCode from '../../../models/DiscountCode';
import PaymentRecord from '../../../models/PaymentRecord';
import Product from '../../../models/Product';
import Subscription from '../../../models/Subscription';
import User from '../../../models/User';
import emailService from '../../../services/emailService';
import { requirePermission } from '../../../shared/authorization';
import { paymentRouter } from '../../billing';
import { invoiceAdminRouter } from '../presentation/routes';

useReplicaSet();

const app = express();
app.use(express.json());
app.use('/payments', paymentRouter);
app.use('/admin', protect, requirePermission('billing.manage'), invoiceAdminRouter);

const DAY = 86_400_000;
const SELLER = { companyName: 'Balkan Estate', address: 'Main Street 1', country: 'North Macedonia', email: 'office@example.com', bankName: 'Test Bank', accountHolder: 'Balkan Estate', iban: 'DE89 3704 0044 0532 0130 00', vatRate: 18 };
const CUSTOMER = { name: 'Ана Петрова', email: 'ana@example.com', productId: 'pro_monthly' };

let admin: Person;
let buyer: Person;
let mails: { to: string; subject: string; text?: string; attachments?: { filename: string; content: Buffer }[] }[];
let mailWorks: boolean;

const asAdmin = (method: 'get' | 'post' | 'put', path: string, body: object = {}) => request(app)[method](`/admin/invoices${path}`).set(admin.auth).send(body);
const redeem = (discountCode: string, who = buyer) => request(app).post('/payments/redeem-code').set(who.auth).send({ discountCode });
const offer = async (who = buyer) => (await request(app).get('/payments/refund').set(who.auth)).body.data;
const sendNow = (id: string) => asAdmin('post', `/${id}/send`);
const paidInvoice = async (more: object = {}) => (await asAdmin('post', '', { ...CUSTOMER, paidOn: new Date().toISOString(), ...more })).body.invoice;

beforeEach(async () => {
  await Product.create([
    { productId: 'pro_monthly', name: 'Pro Monthly', type: 'subscription', tier: 'pro', price: 25, currency: 'EUR', billingPeriod: 'monthly', isActive: true, listingsLimit: 30 },
    { productId: 'pro_yearly', name: 'Pro Yearly', type: 'subscription', tier: 'pro', price: 250, currency: 'EUR', billingPeriod: 'yearly', isActive: true, listingsLimit: 500 },
  ]);
  [admin, buyer] = [await signInAs({ role: 'super_admin' }), await signInAs({ role: 'private_seller' })];
  mails = [];
  mailWorks = true;
  jest.spyOn(emailService, 'isConfigured', 'get').mockReturnValue(true);
  jest.spyOn(emailService, 'sendEmail').mockImplementation(async (mail) => { mails.push(mail); });
  jest.spyOn(emailService, 'sendEmailDirect').mockImplementation(async (mail) => { if (!mailWorks) throw new Error('down'); mails.push(mail); });
  await asAdmin('put', '/seller', SELLER);
});
afterEach(() => jest.restoreAllMocks());

describe('company details', () => {
  it('are checked, and nothing is written without them', async () => {
    expect((await asAdmin('put', '/seller', { ...SELLER, iban: 'DE89 3704 0044 0532 0130 01' })).body).toMatchObject({ code: 'INVALID_FIELD', field: 'iban' });
    await (await import('../infrastructure/models/Invoice')).InvoiceSeller.deleteMany({});
    expect((await asAdmin('post', '', CUSTOMER)).body.code).toBe('SELLER_MISSING');
  });
  it('are for staff only', async () => {
    expect((await request(app).get('/admin/invoices').set(buyer.auth)).status).toBe(403);
  });
});

describe('an invoice before the payment', () => {
  it('is sent only when somebody asks for it, as a PDF without a code', async () => {
    const { body, status } = await asAdmin('post', '', CUSTOMER);
    expect(status).toBe(201);
    expect(body).toMatchObject({ mailed: 'not_asked', invoice: { number: expect.stringMatching(/^BE-\d{4}-0001$/), status: 'open', amount: 25, currency: 'EUR' } });
    expect(body.invoice.code).toBeUndefined();
    expect(mails).toEqual([]);
    expect((await sendNow(body.invoice.id)).body.mailed).toBe('sent');
    const [mail] = mails;
    expect(mail.to).toBe('ana@example.com');
    expect(mail.attachments?.[0].filename).toBe(`invoice-${body.invoice.number}.pdf`);
    expect(mail.attachments?.[0].content.subarray(0, 5).toString()).toBe('%PDF-');
  });

  it('numbers ten at once without a gap or a double', async () => {
    const all = await Promise.all(Array.from({ length: 10 }, () => asAdmin('post', '', CUSTOMER)));
    expect(all.map(({ body }) => Number(body.invoice.number.slice(-4))).sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  });

  it('gives one code, also when "paid" is pressed twice', async () => {
    const { id } = (await asAdmin('post', '', CUSTOMER)).body.invoice;
    const both = await Promise.all([1, 2].map(() => asAdmin('post', `/${id}/paid`, { paidOn: new Date().toISOString() })));
    expect(both.map(({ status }) => status).sort()).toEqual([200, 409]);
    expect(await DiscountCode.countDocuments()).toBe(1);
  });

  it('can be cancelled only while it is open', async () => {
    const { id } = (await asAdmin('post', '', CUSTOMER)).body.invoice;
    expect((await asAdmin('post', `/${id}/cancel`)).body.invoice.status).toBe('cancelled');
    expect((await asAdmin('post', `/${id}/paid`, { paidOn: new Date().toISOString() })).status).toBe(409);
    expect((await asAdmin('post', `/${id}/send`)).status).toBe(409);
  });

  it('is found under its status and under no other', async () => {
    const open = (await asAdmin('post', '', CUSTOMER)).body.invoice;
    const paid = await paidInvoice();
    const numbers = async (status: string) => {
      const { status: http, body } = await asAdmin('get', `?page=1${status && `&status=${status}`}`);
      expect(http).toBe(200);
      return body.items.map((item: { number: string }) => item.number);
    };
    expect(await numbers('')).toEqual([paid.number, open.number]);
    expect(await numbers('open')).toEqual([open.number]);
    expect(await numbers('paid')).toEqual([paid.number]);
    expect(await numbers('refunded')).toEqual([]);
    expect(await numbers('cancelled')).toEqual([]);
  });

  it('stays when the email fails, and says so', async () => {
    mailWorks = false;
    const { body } = await sendNow((await asAdmin('post', '', CUSTOMER)).body.invoice.id);
    expect(body).toMatchObject({ mailed: 'failed', invoice: { status: 'open' } });
    expect(body.invoice.sentAt).toBeUndefined();
  });
});

describe('the code of a paid invoice', () => {
  it('is emailed on request and starts the plan as paid, with one receipt only', async () => {
    const { id, code, number } = await paidInvoice();
    expect(mails).toEqual([]);
    await sendNow(id);
    expect(mails[0].text).toContain(code);
    mails = [];
    expect((await redeem(code.toLowerCase())).body).toMatchObject({ success: true, subscription: { plan: 'pro_monthly' } });
    expect(await PaymentRecord.findOne({ userId: buyer.id }).lean()).toMatchObject({ amount: 25, storeTransactionId: `invoice_${number}`, status: 'completed' });
    expect(await User.findById(buyer.id)).toMatchObject({ isSubscribed: true, subscriptionPlan: 'pro_monthly' });
    expect(mails.filter(({ subject }) => /invoice|receipt/i.test(subject))).toEqual([]);
    expect((await redeem(code)).status).toBe(400);
  });

  it('does not open the yearly plan', async () => {
    const { code } = await paidInvoice();
    const res = await request(app).post('/payments/apply-free-subscription').set(buyer.auth).send({ productId: 'pro_yearly', discountCode: code });
    expect(res.body.code).toBe('CODE_OTHER_PRODUCT');
    expect(await Subscription.countDocuments()).toBe(0);
  });

  it('adds a month when the plan still runs', async () => {
    await redeem((await paidInvoice()).code);
    await redeem((await paidInvoice()).code);
    const plans = await Subscription.find({ userId: buyer.id });
    expect(plans).toHaveLength(1);
    expect(+plans[0].expirationDate - Date.now()).toBeGreaterThan(55 * DAY);
  });
});

describe('a refund', () => {
  const started = async () => { const invoice = await paidInvoice(); await redeem(invoice.code); return invoice; };

  it('can be asked for within 7 days, and ends the plan once staff made it', async () => {
    const { id } = await started();
    expect(await offer()).toMatchObject({ possible: true, amount: 25 });
    expect((await request(app).post('/payments/refund-request').set(buyer.auth).send({ note: 'Not for me' })).body.data.requestedAt).toBeTruthy();
    expect((await asAdmin('get', '')).body.items[0].plan).toMatchObject({ refundNote: 'Not for me', refundPossible: true });
    expect(await User.findById(buyer.id)).toMatchObject({ isSubscribed: true });

    mails = [];
    const { body } = await asAdmin('post', `/${id}/refund`, { reason: 'Asked in time' });
    expect(body).toMatchObject({ mailed: 'not_asked', invoice: { status: 'refunded', refund: { amount: 25 } } });
    expect(mails).toEqual([]);
    await sendNow(id);
    expect(mails[mails.length - 1]?.attachments?.[0].filename).toMatch(/^credit-note-/);
    expect(await User.findById(buyer.id)).toMatchObject({ isSubscribed: false });
    expect((await asAdmin('post', `/${id}/refund`, { reason: 'Again' })).status).toBe(409);
  });

  it('is refused after 7 days, unless staff decide otherwise', async () => {
    const { id } = await started();
    await PaymentRecord.updateOne({}, { $set: { transactionDate: new Date(Date.now() - 8 * DAY) } });
    expect(await offer()).toMatchObject({ possible: false, reason: 'too_late' });
    expect((await request(app).post('/payments/refund-request').set(buyer.auth).send({})).body.code).toBe('REFUND_NOT_POSSIBLE');
    expect((await asAdmin('post', `/${id}/refund`, { reason: 'Kind' })).body).toMatchObject({ code: 'OUTSIDE_POLICY', reason: 'too_late' });
    expect((await asAdmin('post', `/${id}/refund`, { reason: 'Kind', amount: 26, outsidePolicy: true })).body.code).toBe('REFUND_TOO_HIGH');
    expect((await asAdmin('post', `/${id}/refund`, { reason: 'Kind', amount: 10, outsidePolicy: true })).body.invoice.refund.amount).toBe(10);
  });

  it('counts the day they asked, not the day staff answer', async () => {
    const { id } = await started();
    const ago = (days: number) => new Date(Date.now() - days * DAY).toISOString();
    await PaymentRecord.updateOne({}, { $set: { transactionDate: new Date(ago(9)) } });
    expect((await asAdmin('post', `/${id}/refund`, { reason: 'By email', askedOn: ago(12) })).body).toMatchObject({ code: 'INVALID_FIELD', field: 'askedOn' });
    expect((await asAdmin('post', `/${id}/refund`, { reason: 'By email', askedOn: ago(1) })).body.code).toBe('OUTSIDE_POLICY');
    expect((await asAdmin('post', `/${id}/refund`, { reason: 'By email', askedOn: ago(4) })).body.invoice.status).toBe('refunded');
  });

  it('keeps a request made on the site in time, however late the answer', async () => {
    const { id } = await started();
    await PaymentRecord.updateOne({}, { $set: { transactionDate: new Date(Date.now() - 9 * DAY), refundRequestedAt: new Date(Date.now() - 4 * DAY) } });
    expect((await asAdmin('get', '')).body.items[0].plan).toMatchObject({ refundPossible: true });
    expect((await asAdmin('post', `/${id}/refund`, { reason: 'Asked in time' })).body.invoice.status).toBe('refunded');
  });

  it('stops a code nobody used', async () => {
    const { id, code } = await paidInvoice();
    expect((await asAdmin('post', `/${id}/refund`, { reason: 'Changed their mind' })).status).toBe(200);
    expect((await redeem(code)).status).toBe(400);
    expect(await Subscription.countDocuments()).toBe(0);
  });
});

describe('a free code', () => {
  it('is emailed on request without an invoice, and is never refunded', async () => {
    const { body } = await asAdmin('post', '/free-codes', CUSTOMER);
    expect(body).toMatchObject({ mailed: 'not_asked', code: { state: 'ready', planName: 'Pro Monthly' } });
    expect(mails).toEqual([]);
    expect((await asAdmin('post', `/free-codes/${body.code.id}/send`)).body.mailed).toBe('sent');
    expect(mails[0].attachments).toBeUndefined();
    await redeem(body.code.code);
    expect(await offer()).toMatchObject({ possible: false, reason: 'nothing_paid' });
    expect((await asAdmin('get', '/free-codes')).body.items[0].state).toBe('used');
    expect((await redeem(body.code.code)).body.code).toBe('CODE_USED_UP');
    expect((await asAdmin('post', `/free-codes/${body.code.id}/send`)).status).toBe(409);
  });

  it('must name its plan to be used without choosing one', async () => {
    await DiscountCode.create({ code: 'HALF50', discountType: 'percentage', discountValue: 50, validUntil: new Date(Date.now() + DAY), createdBy: admin.id });
    expect((await redeem('HALF50')).body.code).toBe('CODE_NEEDS_PLAN');
    expect((await redeem('PLAN-UNKNOWN1')).body.code).toBe('CODE_INVALID');
  });
});

it('gives the PDF for download', async () => {
  const { id } = await paidInvoice();
  const pdf = await asAdmin('get', `/${id}/pdf`);
  expect(pdf.headers['content-type']).toBe('application/pdf');
  expect((await asAdmin('get', `/${id}/pdf?document=credit-note`)).status).toBe(404);
});
