import request from 'supertest';
import '../../../models/Agency';
import Notification from '../../../models/Notification';
import Property from '../../../models/Property';
import Viewing from '../../../models/Viewing';
import viewingRoutes from '../../../routes/viewingRoutes';
import { appWith, signInAs, type Person } from '../../../__tests__/security/helpers';

jest.mock('../../../services/emailService', () => new Proxy({}, { get: (_, name) => (name === '__esModule' ? true : jest.fn().mockResolvedValue(undefined)) }));

const app = appWith('/api/viewings', viewingRoutes);
const day = new Date(Date.now() + 3 * 86_400_000).toISOString().slice(0, 10);

const homeOf = async (seller: Person): Promise<string> => {
  const home = new Property({ sellerId: seller.id, title: 'Test flat', city: 'Tirana', country: 'Albania', propertyType: 'apartment', status: 'active' });
  await home.save({ validateBeforeSave: false });
  return String(home._id);
};
const ask = (propertyId: string, visitorEmail: string, timeSlot: string, who?: Person) =>
  request(app).post('/api/viewings').set(who?.auth ?? {}).send({ propertyId, date: day, timeSlot, visitorName: 'A Visitor', visitorEmail });
const mine = async (who: Person) => (await request(app).get('/api/viewings/mine').set(who.auth)).body.viewings as { timeSlot: string; status: string; cancelReason?: string }[];
const answer = async (seller: Person, timeSlot: string, body: Record<string, string>) => {
  const viewing = await Viewing.findOne({ timeSlot });
  return request(app).patch(`/api/viewings/${viewing!._id}/status`).set(seller.auth).send(body);
};
const told = async (who: Person, count: number) => {
  for (let i = 0; i < 40 && (await Notification.countDocuments({ userId: who.id })) < count; i += 1) await new Promise((done) => setTimeout(done, 25));
  return Notification.find({ userId: who.id }).sort({ createdAt: 1 }).lean();
};

describe('the viewings somebody asked for', () => {
  it('are in their account, with the owner\'s answer and reason, and in nobody else\'s', async () => {
    const [seller, visitor, other] = await Promise.all([signInAs({ role: 'agent' }), signInAs({ isEmailVerified: true }), signInAs({ isEmailVerified: true })]);
    const home = await homeOf(seller);
    expect((await ask(home, 'another-address@example.com', '10:00', visitor)).status).toBe(201);
    expect(await mine(visitor)).toMatchObject([{ timeSlot: '10:00', status: 'pending', property: { title: 'Test flat' } }]);

    await answer(seller, '10:00', { status: 'cancelled', cancelReason: 'Already sold' });
    expect(await mine(visitor)).toMatchObject([{ status: 'cancelled', cancelReason: 'Already sold' }]);
    expect(await mine(other)).toEqual([]);
    expect(JSON.stringify(await mine(visitor))).not.toContain(seller.email);
    expect((await request(app).get('/api/viewings/mine')).status).toBe(401);
  });

  it('asked without signing in, show only to whoever confirmed that address', async () => {
    const seller = await signInAs({ role: 'agent' });
    const [confirmed, unconfirmed] = await Promise.all([signInAs({ isEmailVerified: true }), signInAs({ isEmailVerified: false })]);
    const home = await homeOf(seller);
    await ask(home, confirmed.email, '11:00');
    await ask(home, unconfirmed.email, '11:30');
    expect(await mine(confirmed)).toHaveLength(1);
    expect(await mine(unconfirmed)).toEqual([]);
  });

  it('bring a notification when approved, and when cancelled later', async () => {
    const [seller, visitor] = await Promise.all([signInAs({ role: 'agent' }), signInAs({})]);
    await ask(await homeOf(seller), visitor.email, '12:00', visitor);
    await answer(seller, '12:00', { status: 'confirmed' });
    const [approved] = await told(visitor, 1);
    expect(approved).toMatchObject({ type: 'viewing_approved', data: { textKey: 'viewingApproved', textParams: { listing: 'Test flat', date: day, time: '12:00' }, actionUrl: '/account/viewings?show=sent' } });
    await answer(seller, '12:00', { status: 'cancelled' });
    expect((await told(visitor, 2))[1]).toMatchObject({ type: 'viewing_declined', data: { textKey: 'viewingCancelled' } });
  });

  it('take a phone number only as registration does', async () => {
    const seller = await signInAs({ role: 'agent' });
    const propertyId = await homeOf(seller);
    const withPhone = (visitorPhone: unknown, timeSlot: string) => request(app).post('/api/viewings')
      .send({ propertyId, date: day, timeSlot, visitorName: 'A Visitor', visitorEmail: 'v@example.com', visitorPhone });
    for (const wrong of ['+389711234567', '071123456', '+38971abc', { $ne: null }, 5]) {
      expect((await withPhone(wrong, '14:00')).body).toMatchObject({ field: 'visitorPhone' });
    }
    expect((await withPhone('+389 71 123 456', '14:00')).status).toBe(201);
    expect((await withPhone('', '14:30')).status).toBe(201);
    expect(await Viewing.findOne({ timeSlot: '14:00' }).lean()).toMatchObject({ visitorPhone: '+38971123456' });
  });
});
