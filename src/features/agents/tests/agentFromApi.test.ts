import { describe, expect, it } from 'vitest';
import { toAgent, toListedAgent, type RawAgent } from '../domain/agentFromApi';

const raw: RawAgent = {
  _id: 'rec1', id: 'virt1', agentId: 'A-1', agencyName: 'Drita Homes',
  userId: { _id: 'u1', id: 'uv1', name: 'Arta', city: 'Tirana' },
  agencyId: { _id: 'ag1', id: 'agv1', logo: 'logo.png', coverGradient: 'from-a to-b' },
  totalSales: 4, rating: 4.5, licenseNumber: 'L-9', score: 120,
};

describe('toAgent', () => {
  it('reads the populated user and agency', () => {
    const agent = toAgent(raw);
    expect(agent).toMatchObject({ id: 'virt1', userId: 'uv1', agencyId: 'agv1', name: 'Arta', city: 'Tirana', agencyLogo: 'logo.png', propertiesSold: 4 });
  });

  it('a licence number not yet verified is pending; none without one', () => {
    expect(toAgent(raw).licenseStatus).toBe('pending');
    expect(toAgent({ ...raw, licenseNumber: undefined }).licenseStatus).toBe('none');
    expect(toAgent({ ...raw, licenseVerified: true }).licenseStatus).toBe('verified');
  });

  it('keeps a positive server score only', () => {
    expect(toAgent(raw).score).toBe(120);
    expect(toAgent({ ...raw, score: 0 }).score).toBeUndefined();
  });

  it('ids that came unpopulated are kept as they came', () => {
    const agent = toAgent({ _id: 'rec2', userId: 'u2', agencyId: 'ag2' });
    expect(agent).toMatchObject({ id: 'rec2', userId: 'u2', agencyId: 'ag2', name: '', gender: 'male', rating: 0 });
  });
});

describe('toListedAgent (the directory\'s shape)', () => {
  it('prefers the record ids and leaves the score and licence state out', () => {
    const agent = toListedAgent(raw);
    expect(agent).toMatchObject({ id: 'rec1', userId: 'u1', agencyId: 'ag1' });
    expect(agent.score).toBeUndefined();
    expect(agent.licenseStatus).toBeUndefined();
  });
});
