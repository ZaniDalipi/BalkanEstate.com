/**
 * Public responses carry public ids (16 characters), never database ids:
 * the listing's seller agency and residence links, the agency leaderboard and
 * the featured cities. The agency lookup accepts the public id, so the
 * listing page's "visit agency" card still opens the agency.
 */
process.env.FRONTEND_DIST_PATH = '/nonexistent';

import request from 'supertest';
import { createApp } from '../app/composition/createApp';
import { createMockUser } from './setup';
import { User } from '../modules/users/models';
import { Agency } from '../modules/agencies/models';
import { sanitizeProperty } from '../modules/properties/domain/responseSanitizer';
import { withPublicIds } from '../modules/agencies/domain/leaderboardIds';
import { encodeId } from '../shared/utils/idObfuscation';
import { OBJECT_ID_PATTERN, PUBLIC_ID_PATTERN } from '../contracts/ids';

const app = createApp();
const RAW = '6b2ff5285dce95025b467378';
const RAW2 = '6b2ff55c1f3bd277fbc6d116';

/** Every string in a value that is a database id. */
const rawIds = (value: unknown): string[] => {
  if (typeof value === 'string') return OBJECT_ID_PATTERN.test(value) ? [value] : [];
  if (Array.isArray(value)) return value.flatMap(rawIds);
  if (value && typeof value === 'object') return Object.values(value).flatMap(rawIds);
  return [];
};

describe('sanitizeProperty', () => {
  const listing = {
    _id: '507f1f77bcf86cd799439011', propertyType: 'apartment', price: 1,
    sellerId: { _id: '507f1f77bcf86cd799439012', name: 'A', agencyId: RAW },
    developmentId: RAW2, buildingId: RAW2, entranceId: RAW2, floorId: RAW2, unitId: RAW2,
  };

  it.each(['list', 'detail'] as const)('sends the seller agency and residence links as public ids (%s)', (context) => {
    const out = sanitizeProperty({ ...listing, sellerId: { ...listing.sellerId } }, context);
    expect(out.sellerId.agencyId).toBe(encodeId(RAW));
    for (const field of ['developmentId', 'buildingId', 'entranceId', 'floorId', 'unitId']) {
      expect(out[field]).toBe(encodeId(RAW2));
    }
    expect(rawIds(out)).toEqual([]);
  });

  it('leaves a listing without those links alone', () => {
    const out = sanitizeProperty({ _id: listing._id, propertyType: 'apartment', price: 1 }, 'list');
    expect(out).not.toHaveProperty('developmentId');
  });
});

describe('withPublicIds (leaderboard)', () => {
  it('encodes the agency, owner and agent ids and keeps the rest', () => {
    const out = withPublicIds({ _id: RAW, name: 'X', ownerId: { _id: RAW2, name: 'O' }, agents: [{ _id: RAW2, name: 'G' }, RAW] });
    expect(out).toMatchObject({ _id: encodeId(RAW), name: 'X', ownerId: { _id: encodeId(RAW2), name: 'O' } });
    expect(out.agents?.[0]).toEqual({ _id: encodeId(RAW2), name: 'G' });
    // An unpopulated agent id stays as it came (not a person object).
    expect(out.agents?.[1]).toBe(RAW);
  });
});

describe('public agency endpoints', () => {
  const makeAgency = async () => {
    const owner = await User.create(createMockUser({ email: 'pub-owner@example.com', role: 'agent', availableRoles: ['agent'] }));
    return Agency.create({
      ownerId: owner._id, name: 'Pub Estates', email: 'pub@example.com', phone: '+38344111222', country: 'Kosovo', city: 'Pristina',
      slug: 'kosovo,pub-estates', invitationCode: 'AGY-PUB-CODE', agents: [owner._id], admins: [],
      subscription: { status: 'active', startDate: new Date(), expiresAt: new Date(Date.now() + 1e9) },
    });
  };

  it('finds an agency by its public id, as well as by database id and slug', async () => {
    const agency = await makeAgency();
    for (const key of [encodeId(String(agency._id)), String(agency._id), 'kosovo,pub-estates']) {
      const res = await request(app).get(`/api/agencies/${encodeURIComponent(key)}`);
      expect(res.status).toBe(200);
      expect(res.body.agency.name).toBe('Pub Estates');
    }
  });

  it('the leaderboard sends public ids and no e-mail addresses', async () => {
    await makeAgency();
    const res = await request(app).get('/api/agencies/leaderboard?limit=5');
    expect(res.status).toBe(200);
    const [top] = res.body.agencies;
    expect(top._id).toMatch(PUBLIC_ID_PATTERN);
    expect(top.ownerId._id).toMatch(PUBLIC_ID_PATTERN);
    expect(top.ownerId).not.toHaveProperty('email');
    expect(top.agents[0]).not.toHaveProperty('email');
    expect(rawIds(res.body)).toEqual([]);
  });
});
