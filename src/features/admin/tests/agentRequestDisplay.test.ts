import { describe, expect, it } from 'vitest';
import { agentRequestOutcomeColor, agentRequestStatusColor, matchesAgentRequestSearch } from '../domain/agentRequestDisplay';

describe('agentRequestDisplay', () => {
  it('colours each status and outcome, grey for anything else', () => {
    expect(agentRequestStatusColor('pending')).toBe('bg-yellow-100 text-yellow-800');
    expect(agentRequestStatusColor('contacted')).toBe('bg-purple-100 text-purple-800');
    expect(agentRequestStatusColor('no_response')).toBe('bg-gray-100 text-gray-800');
    expect(agentRequestOutcomeColor('success')).toBe('bg-green-100 text-green-800');
    expect(agentRequestOutcomeColor('not_interested')).toBe('bg-red-100 text-red-800');
    expect(agentRequestOutcomeColor('other')).toBe('bg-gray-100 text-gray-800');
  });

  it('search matches email and place in any case, the phone as typed, and everything when empty', () => {
    const r = { email: 'Ana@Example.test', phone: '+382 69 111', location: 'Budva' };
    expect(matchesAgentRequestSearch(r, '')).toBe(true);
    expect(matchesAgentRequestSearch(r, 'ANA@')).toBe(true);
    expect(matchesAgentRequestSearch(r, 'budva')).toBe(true);
    expect(matchesAgentRequestSearch(r, '69 111')).toBe(true);
    expect(matchesAgentRequestSearch(r, 'kotor')).toBe(false);
  });
});
