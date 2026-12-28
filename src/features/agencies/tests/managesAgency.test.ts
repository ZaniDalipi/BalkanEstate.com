import { describe, expect, it } from 'vitest';
import { isAdminOf, managesAgency, withoutAdmin } from '../utils/managesAgency';

const people = [{ _id: 'carl', name: 'Carl' }, { _id: 'yara', name: 'Yara' }];

describe('the admins of an agency', () => {
  it('are found whether they are answered as people or as ids', () => {
    expect([isAdminOf(people, 'carl'), isAdminOf(['carl'], 'carl')]).toEqual([true, true]);
    expect([isAdminOf(people, 'milo'), isAdminOf(undefined, 'carl'), isAdminOf([{}], '')]).toEqual([false, false, false]);
  });

  it('can be taken away in both forms', () => {
    expect(withoutAdmin(people, 'carl')).toEqual([people[1]]);
    expect(withoutAdmin(['carl', 'yara'], 'carl')).toEqual(['yara']);
    expect(withoutAdmin(undefined, 'carl')).toEqual([]);
  });

  it('manage it, like its owner, and nobody else does', () => {
    const agency = { ownerId: { _id: 'olga' }, admins: people };
    expect(['olga', 'carl', 'milo'].map((id) => managesAgency(agency, { id }))).toEqual([true, true, false]);
  });
});
