process.env.SKIP_TEST_DB = 'true';

import mongoose from 'mongoose';
import { allow, childOf, deny, denyHidden, enforce, hasPermission, idOf, isOneOf, ownerOnly, sameId, toActor } from '../../shared/authorization';

const id = () => new mongoose.Types.ObjectId();

describe('permissions', () => {
  it('are denied to every role that is not listed', () => {
    for (const role of ['buyer', 'agent', 'private_seller', 'constructor', '__proto__', '', undefined]) {
      expect(hasPermission(role, 'users.manage')).toBe(false);
    }
    expect(hasPermission('admin', 'users.manage')).toBe(true);
    expect(hasPermission('super_admin', 'audit.read')).toBe(true);
  });
});

describe('ownership', () => {
  it('compares ids in every form they come in', () => {
    const owner = id();
    expect(sameId(owner, String(owner))).toBe(true);
    expect(sameId({ _id: owner, name: 'x' }, owner)).toBe(true);
    expect(isOneOf(String(owner), [id(), { _id: owner }])).toBe(true);
    expect(idOf({ $ne: null })).toBeNull();
  });

  it('never matches two missing owners', () => {
    expect(sameId(undefined, undefined)).toBe(false);
    expect(sameId(null, '')).toBe(false);
  });

  it('lets the owner in, a stranger not, an admin only where the rule says so', () => {
    const owner = toActor({ _id: id(), role: 'agent' });
    const stranger = toActor({ _id: id(), role: 'agent' });
    const admin = toActor({ _id: id(), role: 'admin' });
    expect(ownerOnly(owner, owner.id)).toEqual(allow);
    expect(ownerOnly(stranger, owner.id).allowed).toBe(false);
    expect(ownerOnly(admin, owner.id).allowed).toBe(false);
    expect(ownerOnly(admin, owner.id, { adminsToo: true })).toEqual(allow);
  });

  it('hides a child that belongs to another parent', () => {
    const parent = id();
    expect(childOf(parent, String(parent))).toEqual(allow);
    expect(childOf(id(), parent)).toMatchObject({ allowed: false, hidden: true });
  });

  it('answers 403, or 404 when even the existence is private', () => {
    const status = (run: () => void) => { try { run(); return 200; } catch (e) { return (e as { statusCode: number }).statusCode; } };
    expect(status(() => enforce(allow))).toBe(200);
    expect(status(() => enforce(deny('no')))).toBe(403);
    expect(status(() => enforce(denyHidden('no')))).toBe(404);
  });
});
