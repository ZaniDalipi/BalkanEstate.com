import { afterEach, describe, expect, it, vi } from 'vitest';
import { tokenService } from './tokenService';

describe('renewing the access token', () => {
  afterEach(() => { vi.unstubAllGlobals(); tokenService.clearTokens(); });

  it('asks the server once when two parts of the page need it, and both get the answer', async () => {
    const fetchMock = vi.fn(async () => ({ ok: true, json: async () => ({ accessToken: 'fixture' }) }));
    vi.stubGlobal('fetch', fetchMock);
    expect(await Promise.all([tokenService.forceRefresh(), tokenService.forceRefresh()])).toEqual([true, true]);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    await tokenService.forceRefresh();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
