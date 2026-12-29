import { describe, expect, it } from 'vitest';
import { describeRoute } from './routeKeys';

const screenKey = (handle: object, params: Record<string, string> = {}) => describeRoute([undefined, handle], params).screenKey;

describe('describeRoute', () => {
  it('names every screen the user can go to', () => {
    const agent = { view: 'agents', detail: 'agent', scrollParams: ['agentId'] };
    const residence = { view: 'developments', detail: 'residence', pageParams: ['slug'] };
    const keys = [
      screenKey({ view: 'agents' }), screenKey(agent, { agentId: '1' }), screenKey(agent, { agentId: '2' }),
      screenKey(residence, { slug: 'a' }), screenKey({ ...residence, screen: 'developer' }, { slug: 'a' }),
    ];
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('keeps a tab on the same screen, and an agent on the same mounted page', () => {
    expect(screenKey({ view: 'account' }, { tab: 'plans' })).toBe(screenKey({ view: 'account' }, { tab: 'profile' }));
    const agent = { view: 'agents', detail: 'agent', scrollParams: ['agentId'] };
    expect(describeRoute([agent], { agentId: '1' }).pageKey).toBe(describeRoute([{ view: 'agents' }], {}).pageKey);
  });
});
