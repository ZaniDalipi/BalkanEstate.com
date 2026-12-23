import { afterEach, describe, expect, it, vi } from 'vitest';

const { apiRequest, isSignedIn } = vi.hoisted(() => ({ apiRequest: vi.fn(async () => ({ property: { id: 'p1' } })), isSignedIn: vi.fn() }));
vi.mock('@/src/infrastructure/api', async (original) => ({ ...(await original<object>()), apiRequest, tokenService: { isSignedIn } }));

const { getProperty } = await import('../data/propertyApi');

describe('getProperty', () => {
  afterEach(() => vi.clearAllMocks());

  // The server shows a draft to its seller only, so it has to know who asks.
  it.each([true, false])('says who asks when signed in (%s)', async (signedIn) => {
    isSignedIn.mockReturnValue(signedIn);
    await getProperty('p1');
    expect(apiRequest).toHaveBeenCalledWith('/properties/p1', { requiresAuth: signedIn });
  });
});
