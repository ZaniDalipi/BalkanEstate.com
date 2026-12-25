import { describe, expect, it } from 'vitest';
import { agentLocation, agentPhotoAlt, agentPriceRange, isAgencyMember } from '../domain/agentCard';

describe('agent card rules', () => {
  it('tells agency members from independent agents', () => {
    expect([isAgencyMember({ agencyName: 'Blue Sea' }), isAgencyMember({ agencyName: 'Independent Agent' }), isAgencyMember({ agencyName: undefined })])
      .toEqual([true, false, false]);
  });

  it('quotes half to 1.8 times the average sale, and nothing without sales', () => {
    expect(agentPriceRange({ totalSalesValue: 1_000_000, propertiesSold: 4 })).toEqual({ min: 125_000, max: 450_000 });
    expect(agentPriceRange({ totalSalesValue: 0, propertiesSold: 4 })).toBeNull();
    expect(agentPriceRange({ totalSalesValue: 5, propertiesSold: 0 })).toBeNull();
  });

  it('places the agent by address, then city and country, then service area, then office', () => {
    expect(agentLocation({ address: 'Rr. 1', city: 'Tirana' })).toBe('Rr. 1');
    expect(agentLocation({ city: 'Tirana', country: 'Albania' })).toBe('Tirana, Albania');
    expect(agentLocation({ country: 'Albania' })).toBe('Albania');
    expect(agentLocation({ serviceAreas: ['Durrës'], officeAddress: 'Office' })).toBe('Durrës');
    expect(agentLocation({ officeAddress: 'Office' })).toBe('Office');
  });

  it('writes the photo alt text', () => {
    expect(agentPhotoAlt({ name: 'Besa', city: 'Tirana', country: 'Albania' })).toBe('Besa - Real Estate Agent in Tirana, Albania');
    expect(agentPhotoAlt({ name: 'Besa', city: undefined, country: undefined })).toBe('Besa - Real Estate Agent');
  });
});
