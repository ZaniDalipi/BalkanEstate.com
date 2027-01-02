/** A phone number is optional for a buyer, needed to sell or to be an agent, and always checked. */
import request from 'supertest';
import authRoutes from '../../../routes/authRoutes';
import User from '../../../models/User';
import { appWith, PASSWORD, signInAs, type Person } from '../../../__tests__/security/helpers';
import { useReplicaSet } from '../../../__tests__/helpers/replicaSet';

const app = appWith('/api/auth', authRoutes);
const register = (fields: object) => request(app).post('/api/auth/signup').send({ email: `phone-${Math.random().toString(36).slice(2)}@example.com`, name: 'Ana Test', password: PASSWORD, ...fields });
const phoneOf = async (id: string) => (await User.findById(id))?.phone;

describe('the phone number of an account', () => {
  // Becoming an agent is saved in one transaction
  useReplicaSet();

  it('can be left out when registering as a buyer, not as an agent or seller', async () => {
    expect((await register({ phone: '' })).status).toBe(201);
    for (const role of ['agent', 'private_seller']) {
      const answer = await register({ role, phone: '' });
      expect([answer.status, answer.body.code]).toEqual([400, 'PHONE_REQUIRED']);
    }
  });

  it('is refused when it is not finished', async () => {
    const answer = await register({ phone: '+3834410' });
    expect([answer.status, answer.body.code]).toEqual([400, 'INVALID_PHONE']);
  });

  it.each(['private_seller', 'agent'])('is needed to switch to %s, and saved with the switch', async (role) => {
    const buyer = await signInAs({ role: 'buyer', phone: undefined });
    const change = (phone?: string) => request(app).post('/api/auth/switch-role').set(buyer.auth).send({ role, phone });
    expect((await change()).body.code).toBe('PHONE_REQUIRED');
    expect((await change('+3834410')).body.code).toBe('INVALID_PHONE');
    expect((await User.findById(buyer.id))?.role).toBe('buyer');
    expect((await change('+38344123456')).status).toBe(200);
    expect(await phoneOf(buyer.id)).toBe('+38344123456');
  });

  it('can be taken away by a buyer, not by a seller', async () => {
    const save = (person: Pick<Person, 'auth'>, phone: string) => request(app).put('/api/auth/profile').set(person.auth).send({ name: 'Ana', phone });
    const buyer = await signInAs({ role: 'buyer', phone: '+38344123456' });
    expect((await save(buyer, '+3834410')).status).toBe(400);
    expect((await save(buyer, '')).status).toBe(200);
    expect(await phoneOf(buyer.id)).toBeFalsy();
    const seller = await signInAs({ role: 'private_seller', phone: '+38344123456' });
    expect((await save(seller, '')).body.code).toBe('PHONE_REQUIRED');
    expect(await phoneOf(seller.id)).toBe('+38344123456');
  });
});
