/**
 * Characterization tests for the achievements API, written before the P3-B3
 * move and kept unchanged after it: paths, methods, bodies, and the optional
 * agent read that turns 403/404 into an empty list. Public API only.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  addAgencyAchievement, addUserAchievement, deleteAgencyAchievement, deleteUserAchievement,
  getAgencyAchievements, getUserAchievements, updateAgencyAchievement, updateUserAchievement,
} from '@/src/features/achievements';
import { API_URL } from '@/src/infrastructure/api/config';
import { tokenService } from '@/src/infrastructure/api/tokenService';

type Call = { path: string; method: string; body?: unknown };
let calls: Call[] = [];
let status = 200;
const item = { id: 'x1', type: 'award', title: 'Top agent', issuingOrganization: 'Org', dateReceived: '2026-01-01', isVerified: false, createdAt: '2026-01-01' };
const input = { type: 'award' as const, title: 'Top agent', issuingOrganization: 'Org', dateReceived: '2026-01-01' };

beforeEach(() => {
  calls = [];
  status = 200;
  tokenService.setAccessToken('token');
  vi.mocked(global.fetch).mockImplementation(async (url: RequestInfo | URL, init?: RequestInit) => {
    const path = String(url).replace(API_URL, '');
    const method = (init?.method || 'GET').toUpperCase();
    if (!path.startsWith('/achievements')) return new Response(JSON.stringify({ csrfToken: 't' }), { status: 200, headers: { 'content-type': 'application/json' } });
    calls.push({ path, method, body: init?.body ? JSON.parse(String(init.body)) : undefined });
    const body = status === 200 ? { achievements: [item], achievement: item, message: 'ok' } : { message: 'nope' };
    return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
  });
});
afterEach(() => tokenService.clearTokens());

describe('achievements API', () => {
  it('sends the same requests', async () => {
    await getUserAchievements('u1');
    await addUserAchievement(input);
    await updateUserAchievement('x1', { title: 'Renamed' });
    await deleteUserAchievement('x1');
    await getAgencyAchievements('ag1');
    await addAgencyAchievement('ag1', input);
    await updateAgencyAchievement('ag1', 'x1', { title: 'Renamed' });
    await deleteAgencyAchievement('ag1', 'x1');
    expect(calls).toMatchSnapshot();
  });

  it.each([403, 404])('reads an agent\'s list as empty on %i; an agency\'s list passes the error on', async (code) => {
    status = code;
    expect(await getUserAchievements('u1')).toEqual([]);
    await expect(getAgencyAchievements('ag1')).rejects.toMatchObject({ statusCode: code });
  });

  it('passes other errors on, with their status code', async () => {
    status = 500;
    await expect(getUserAchievements('u1')).rejects.toMatchObject({ statusCode: 500 });
  });
});
