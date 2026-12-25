import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { acceptConfirmation, cancelConfirmation, useConfirmationStore } from './changeConfirmation';
import { apiRequest, blobRequest, uploadRequest } from './httpClient';
import { tokenService } from './tokenService';

const HEADER = 'X-Change-Confirmation';
const json = (status: number, body: unknown): Response => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
const needs = (): Response => json(403, { code: 'CONFIRMATION_REQUIRED', message: 'Please confirm that it is you first' });
const server = vi.fn<(url: string, init: RequestInit) => Promise<Response>>();
const sent = (): (string | undefined)[] => server.mock.calls.map(([, init]) => (init.headers as Record<string, string>)[HEADER]);
const asked = (): Promise<void> => vi.waitFor(() => expect(useConfirmationStore.getState().isAsking).toBe(true));
const change = () => apiRequest('/admin/users/1', { method: 'PATCH', body: { name: 'A' }, requiresAuth: true });

describe('Confirming a change', () => {
  beforeEach(() => {
    // The server lets a request through once it carries a confirmation.
    server.mockReset().mockImplementation(async (_url, init) => ((init.headers as Record<string, string>)[HEADER] ? json(200, { ok: true }) : needs()));
    vi.stubGlobal('fetch', server);
    document.cookie = '__csrf=token';
    tokenService.setAccessToken('access');
  });
  afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); acceptConfirmation({ confirmation: 'old', validForSeconds: 0 }); });

  it('asks, sends the change again, and does not ask for the next ones', async () => {
    const result = change();
    await asked();
    acceptConfirmation({ confirmation: 'proof', validForSeconds: 60 });
    expect(await result).toEqual({ ok: true });
    expect(useConfirmationStore.getState().isAsking).toBe(false);
    await change();
    expect(sent()).toEqual([undefined, 'proof', 'proof']);
  });

  it('asks once for changes sent together, uploads and files included', async () => {
    const all = Promise.all([change(), uploadRequest('/admin/upload', new FormData()), blobRequest('/admin/export')]);
    await vi.waitFor(() => expect(server).toHaveBeenCalledTimes(3));
    await asked();
    acceptConfirmation({ confirmation: 'proof', validForSeconds: 60 });
    await all;
    expect(sent()).toEqual([undefined, undefined, undefined, 'proof', 'proof', 'proof']);
  });

  it('does not ask twice when an answer comes in late', async () => {
    let answerLate: (response: Response) => void = () => undefined;
    server.mockImplementationOnce(() => new Promise((resolve) => { answerLate = resolve; }));
    const late = change();
    await vi.waitFor(() => expect(server).toHaveBeenCalledTimes(1));
    const other = change();
    await asked();
    acceptConfirmation({ confirmation: 'proof', validForSeconds: 60 });
    await other;
    answerLate(needs());
    expect(await late).toEqual({ ok: true });
  });

  it('changes nothing after cancelling, and says so', async () => {
    const result = change();
    await asked();
    cancelConfirmation('Nothing was changed.');
    await expect(result).rejects.toMatchObject({ code: 'CONFIRMATION_CANCELLED', message: 'Nothing was changed.' });
    expect(server).toHaveBeenCalledTimes(1);
  });

  it('asks again when the minute is over, and never sends it with a reading request', async () => {
    acceptConfirmation({ confirmation: 'proof', validForSeconds: 60 });
    server.mockImplementation(async () => json(200, {}));
    await apiRequest('/admin/users', { requiresAuth: true });
    await change();
    vi.useFakeTimers({ now: Date.now() + 58_000, toFake: ['Date'] });
    await change();
    expect(sent()).toEqual([undefined, 'proof', undefined]);
  });

  it('leaves other refusals as they are', async () => {
    server.mockImplementation(async () => json(403, { code: 'FORBIDDEN', message: 'No' }));
    await expect(change()).rejects.toMatchObject({ code: 'FORBIDDEN' });
    expect(useConfirmationStore.getState().isAsking).toBe(false);
  });
});
