process.env.SKIP_TEST_DB = 'true';

import { agencyRoleOf, canRemoveMember, isManager, workScope } from '../../../shared/authorization';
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

  it('removes members only, never the owner or somebody else\'s agent', () => {
    expect(canRemoveMember(agency, 'agent').allowed).toBe(true);
    expect(canRemoveMember(agency, 'owner').allowed).toBe(false);
    expect(canRemoveMember(agency, 'stranger').allowed).toBe(false);
  });
});

it('leaves plan, coupons and codes out of the public record without touching the original', () => {
  const record = { name: 'A', invitationCode: 'x', subscription: {}, promotionCoupons: {}, agentDetails: [], agentCoupons: [] };
  expect(withoutMemberFields(record)).toEqual({ name: 'A' });
  expect(record.invitationCode).toBe('x');
});
