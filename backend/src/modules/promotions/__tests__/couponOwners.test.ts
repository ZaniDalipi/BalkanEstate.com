import { Types } from 'mongoose';
import { useReplicaSet } from '../../../__tests__/helpers/replicaSet';
import { signInAs } from '../../../__tests__/security/helpers';
import Agency from '../../../models/Agency';
import User from '../../../models/User';
import { couponOwners } from '../application/couponOwners';
import { withoutAccountId } from '../domain/couponText';

useReplicaSet();

it('names the agency, the agent or the user a code was made for', async () => {
  const [owner, agent, seller] = await Promise.all([signInAs({ role: 'agent' }), signInAs({ role: 'agent' }), signInAs({ role: 'private_seller' })]);
  await User.updateOne({ _id: owner.id }, { name: 'Ana Petrova' });
  await User.updateOne({ _id: agent.id }, { name: 'Ivo Agent' });
  await User.updateOne({ _id: seller.id }, { name: 'Maria Kola' });
  await Agency.collection.insertOne({ name: 'Adria Homes', ownerId: new Types.ObjectId(String(owner.id)), slug: 'adria' });
  const gone = new Types.ObjectId();
  const ownerOf = await couponOwners([owner.id, agent.id, seller.id, seller.id, gone, undefined]);
  expect(ownerOf(owner.id)).toEqual({ kind: 'agency', name: 'Adria Homes', person: 'Ana Petrova' });
  expect(ownerOf(agent.id)).toMatchObject({ kind: 'agent', name: 'Ivo Agent' });
  expect(ownerOf(seller.id)).toMatchObject({ kind: 'user', name: 'Maria Kola' });
  expect(ownerOf(gone)).toEqual({ kind: 'gone' });
  expect(ownerOf(undefined)).toBeNull();
});

it('leaves the id out of older descriptions, and other text alone', () => {
  expect(withoutAccountId('Pro subscription highlight coupon for user 6b38103347a1f2c3d4e5f601')).toBe('Pro subscription highlight coupon');
  expect(withoutAccountId('Summer sale for user groups')).toBe('Summer sale for user groups');
  expect(withoutAccountId(undefined)).toBeUndefined();
});
