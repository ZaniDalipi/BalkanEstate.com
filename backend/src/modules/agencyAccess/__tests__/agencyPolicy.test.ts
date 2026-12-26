process.env.SKIP_TEST_DB = 'true';

import { agencyRoleOf, canRemoveMember, isManager, workScope } from '../domain/agencyPolicy';
import { memberRecord } from '../domain/memberRecord';
import { withoutMemberFields } from '../domain/publicAgency';

const agency = { ownerId: 'owner', admins: ['chief', 'left'], agents: ['owner', 'chief', 'agent'] };

describe('roles in an agency', () => {
  it.each([['owner', 'owner'], ['chief', 'admin'], ['agent', 'member'], ['left', null], ['stranger', null], [undefined, null]])('%s is %s', (person, role) => {
    expect(agencyRoleOf(agency, person)).toBe(role);
  });

  it('gives managers everybody\'s work and members their own', () => {
    expect(workScope(agency, 'chief')).toEqual(agency.agents);
    expect(workScope(agency, 'agent')).toEqual(['agent']);
    expect(workScope(agency, 'stranger')).toEqual([]);
    expect([null, 'member', 'admin', 'owner'].map((role) => isManager(role as null))).toEqual([false, false, true, true]);
  });

  it.each([
    ['owner', 'agent', true], ['owner', 'chief', true], ['owner', 'owner', false], ['owner', 'stranger', false],
    ['chief', 'agent', true], ['chief', 'owner', false], ['chief', 'chief', false],
    ['agent', 'chief', false], ['agent', 'agent', false], ['stranger', 'agent', false],
  ])('%s taking out %s: %s', (by, who, allowed) => {
    expect(canRemoveMember(agency, by, who).allowed).toBe(allowed);
  });

  it('knows somebody by their latest membership', () => {
    const old = { userId: 'agent', joinedAt: new Date(1), isActive: false };
    const now = { userId: 'agent', joinedAt: new Date(2), isActive: true };
    expect(memberRecord([now, old], 'agent')).toBe(now);
    expect(memberRecord([old], 'owner')).toBeUndefined();
  });
});

it('leaves plan, coupons and codes out of the public record without touching the original', () => {
  const record = { name: 'A', invitationCode: 'x', subscription: {}, promotionCoupons: {}, agentDetails: [], agentCoupons: [] };
  expect(withoutMemberFields(record)).toEqual({ name: 'A' });
  expect(record.invitationCode).toBe('x');
});
