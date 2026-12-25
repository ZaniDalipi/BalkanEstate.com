import fs from 'fs';
import path from 'path';
import request from 'supertest';
import type { Router } from 'express';
import adminRoutes from '../../../routes/adminRoutes';
import listingSourceRoutes from '../../../routes/listingSourceRoutes';
import User from '../../../models/User';
import { changeUserRole } from '../../../services/userRoleService';
import { appWith, signInAs } from '../../../__tests__/security/helpers';
import { isAllowedAddress, parseAddressList } from '../domain/adminNetwork';
import { needsConfirmation } from '../domain/changesNeedingConfirmation';
import { permissionForAdminPath } from '../domain/adminRoutePermissions';

interface Layer { route?: { path: string; methods: Record<string, boolean> }; handle?: { stack?: Layer[] } }

/** Every address the router really answers, nested routers included. */
const addressesOf = (router: Router): [string, string][] => {
  const walk = (stack: Layer[]): [string, string][] => stack.flatMap((layer) => {
    if (layer.route) return Object.keys(layer.route.methods).map((method): [string, string] => [method.toUpperCase(), layer.route!.path]);
    return layer.handle?.stack ? walk(layer.handle.stack) : [];
  });
  return walk((router as unknown as { stack: Layer[] }).stack);
};

const app = appWith('/api/admin', adminRoutes);
const sample = (path: string): string => `/api/admin${path.replace(/:[A-Za-z]+/g, '64b000000000000000000001')}`;

describe('the admin area', () => {
  const addresses = addressesOf(adminRoutes);

  it('has a rule for every address it answers', () => {
    expect(addresses.length).toBeGreaterThan(100);
    expect(addresses.filter(([method, path]) => permissionForAdminPath(method, path) === null)).toEqual([]);
  });

  it('refuses an address nobody made a rule for', () => {
    for (const path of ['/new-thing', '/', '/__proto__', '/constructor', '/USERS']) expect(permissionForAdminPath('GET', path)).toBeNull();
  });

  it('asks for more to write than to read', () => {
    expect(permissionForAdminPath('GET', '/users')).toBe('users.read');
    expect(permissionForAdminPath('DELETE', '/users/1')).toBe('users.manage');
    expect(permissionForAdminPath('PUT', '/users/1/role')).toBe('users.assignRole');
  });

  it('refuses visitors and every ordinary role on every address', async () => {
    const agent = await signInAs({ role: 'agent' });
    const answers = await Promise.all(addresses.map(async ([method, path]) => {
      const call = method.toLowerCase() as 'get';
      const [visitor, member] = await Promise.all([request(app)[call](sample(path)), request(app)[call](sample(path)).set(agent.auth)]);
      return { path: `${method} ${path}`, visitor: visitor.status, member: member.status };
    }));
    expect(answers.filter(({ visitor, member }) => visitor !== 401 || member !== 403)).toEqual([]);
  }, 60_000);

  it('lets both admin roles in', async () => {
    for (const role of ['admin', 'super_admin']) {
      const admin = await signInAs({ role });
      expect((await request(app).get('/api/admin/users').set(admin.auth)).status).toBe(200);
    }
  });

  it('protects listing sources the same way', async () => {
    const sources = appWith('/api/admin/listing-sources', listingSourceRoutes);
    const seller = await signInAs({ role: 'private_seller' });
    expect((await request(sources).get('/api/admin/listing-sources').set(seller.auth)).status).toBe(403);
    expect((await request(sources).post('/api/admin/listing-sources').send({})).status).toBe(401);
  });

  it('asks who it is before every change, and never before reading', async () => {
    const boss = await signInAs({ role: 'super_admin' });
    const changes = addresses.filter(([method]) => method !== 'GET');
    const answers = await Promise.all(changes.map(async ([method, path]) => {
      const res = await request(app)[method.toLowerCase() as 'post'](sample(path)).set({ Authorization: boss.auth.Authorization });
      return { address: `${method} ${path}`, asks: res.status === 403 && res.body.code === 'CONFIRMATION_REQUIRED' };
    }));
    expect(answers.filter(({ asks }) => !asks).map(({ address }) => address)).toEqual([
      'POST /users/:id/two-step/reset', // asks for a code of the admin's own app itself
      'POST /email-configs/:key/preview',
      'POST /email-templates/preview/:templateType',
    ]);
    expect(changes.length).toBeGreaterThan(70);
    for (const method of ['GET', 'HEAD']) expect(needsConfirmation(method, '/users')).toBe(false);
    for (const path of ['/new-thing', '/users/preview', '/email-configs/a/b/preview', '/']) expect(needsConfirmation('POST', path)).toBe(true);
  }, 60_000);

  it('asks the same outside /api/admin', () => {
    const folder = path.join(__dirname, '../../../routes');
    const lines = fs.readdirSync(folder).filter((name) => name !== 'adminRoutes.ts').flatMap((name) => fs.readFileSync(path.join(folder, name), 'utf8').split('\n').map((line) => ({ name, line })));
    const adminChanges = lines.filter(({ line }) => /router\.(post|put|patch|delete)\(/.test(line) && /requirePermission\(|checkAdminRole/.test(line));
    expect(adminChanges.length).toBeGreaterThan(30);
    expect(adminChanges.filter(({ line }) => !line.includes('requireConfirmedChange') && !line.includes('/preview')).map(({ name, line }) => `${name}: ${line}`)).toEqual([]);
  });

  it('signs an admin out everywhere when the role is taken away', async () => {
    const boss = await signInAs({ role: 'super_admin' });
    const admin = await signInAs({ role: 'admin' });
    const result = await changeUserRole((await User.findById(boss.id))!, admin.id, 'buyer');
    expect(result.ok).toBe(true);
    expect((await request(app).get('/api/admin/users').set(admin.auth)).status).toBe(401);
  });

  it('does not let an ordinary admin make admins', async () => {
    const admin = await signInAs({ role: 'admin' });
    const friend = await signInAs();
    expect((await request(app).put(`/api/admin/users/${friend.id}/role`).set(admin.auth).send({ role: 'super_admin' })).status).toBe(403);
    expect((await User.findById(friend.id).lean())!.role).toBe('buyer');
  });
});

describe('the address list', () => {
  const allowed = parseAddressList(' 203.0.113.7, 10.8.0.0/16 ,2001:db8::/32, nonsense');
  it.each([
    ['203.0.113.7', true], ['::ffff:203.0.113.7', true], ['10.8.3.4', true], ['2001:db8::5', true], ['127.0.0.1', true],
    ['203.0.113.8', false], ['10.9.0.1', false], ['admin.balkanestate.com', false], ['', false],
  ])('%s → %s', (address, expected) => expect(isAllowedAddress(address, allowed)).toBe(expected));
});
