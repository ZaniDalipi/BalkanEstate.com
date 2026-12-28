import { describe, expect, it } from 'vitest';
import { QueryClient } from '@tanstack/react-query';
import { agencyDashboardKeys } from '../api/agencyDashboardKeys';

describe('the keys of the agency dashboard', () => {
  it.each(['properties', 'inquiries'] as const)('a change of the %s refreshes every page and filter of this agency only', async (list) => {
    const client = new QueryClient();
    const [shown, other] = [agencyDashboardKeys[list]('a', { page: 2, status: 'active' }), agencyDashboardKeys[list]('b', { page: 1 })];
    client.setQueryData(shown, []);
    client.setQueryData(other, []);
    await client.invalidateQueries({ queryKey: agencyDashboardKeys[list]('a') });
    expect(client.getQueryState(shown)?.isInvalidated).toBe(true);
    expect(client.getQueryState(other)?.isInvalidated).toBe(false);
  });
});
