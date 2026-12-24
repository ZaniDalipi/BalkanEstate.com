/**
 * Golden values for the agency and agent scores, recorded from the code before
 * the P3-B5 move and kept unchanged after it.
 */
import { describe, expect, it } from 'vitest';
import type { Agency, Agent } from '@/src/shared/types/models';
import { calcAgencyScore, calcAgencyScoreBreakdown, getAgencyAchievementBadge } from '@/src/features/agencies/domain/agencyScoring';
import { calcScore, calcScoreBreakdown, getAchievementBadge } from '@/src/features/agents/domain/agentScoring';

const agencies = {
  empty: {} as Agency,
  negative: { totalProperties: -3, totalAgents: 1 } as unknown as Agency,
  storedScore: { score: 99, totalProperties: 50 } as unknown as Agency,
  growing: { totalProperties: 6, totalAgents: 3 } as unknown as Agency,
  topTeam: { totalProperties: 2, totalAgents: 9 } as unknown as Agency,
  established: { totalProperties: 1, totalAgents: 1, yearsInBusiness: 12 } as unknown as Agency,
  featured: { totalProperties: 1, isFeatured: true } as unknown as Agency,
  small: { totalProperties: 4, totalAgents: 2, yearsInBusiness: 1, rating: 3.5, totalReviews: 3 } as unknown as Agency,
  large: {
    totalProperties: 180, totalAgents: 25, yearsInBusiness: 15, rating: 4.8, totalReviews: 120, isFeatured: true,
    salesStats: { totalSales: 90 },
  } as unknown as Agency,
};

const agents = {
  empty: {} as Agent,
  storedScore: { score: 42, rating: 5 } as unknown as Agent,
  topRated: { rating: 4.7, totalReviews: 4 } as unknown as Agent,
  mostActive: { rating: 3, activeListings: 12 } as unknown as Agent,
  mostReviewed: { rating: 4, totalReviews: 7 } as unknown as Agent,
  risingStar: { rating: 3.6, activeListings: 4 } as unknown as Agent,
  starter: { rating: 3, propertiesSold: 1 } as unknown as Agent,
  veteran: { rating: 6, propertiesSold: 60, activeListings: 25, totalReviews: 30 } as unknown as Agent,
};

describe('agency score (golden values)', () => {
  it.each(Object.entries(agencies))('%s', (_name, agency) => {
    expect({
      score: calcAgencyScore(agency),
      breakdown: calcAgencyScoreBreakdown(agency),
      badge: getAgencyAchievementBadge(agency)?.label ?? null,
    }).toMatchSnapshot();
  });
});

describe('agent score (golden values)', () => {
  it.each(Object.entries(agents))('%s', (_name, agent) => {
    expect({
      score: calcScore(agent),
      breakdown: calcScoreBreakdown(agent),
      badge: getAchievementBadge(agent)?.label ?? null,
    }).toMatchSnapshot();
  });
});
