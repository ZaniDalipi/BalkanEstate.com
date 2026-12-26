import { describe, expect, it } from 'vitest';
import { agentsNearQuery, hasPlace, placeName, readPoint, withoutPlace } from '../domain/agentPlace';
import { agentRequest, type AgentSearch } from '../domain/agentSearch';

const SEARCH: AgentSearch = {
  q: '', in: 'all', specialization: [], minRating: null, minExperience: null, price: null, licensed: false, sort: 'rating',
  near: null, city: '', area: '', country: '', inCountry: '', inCity: '',
};

describe('agents near a place', () => {
  it('links to a home by neighbourhood and city, its position rounded so it does not give the address away', () => {
    expect(agentsNearQuery({ lat: 41.99612, lng: 21.43314, city: 'Skopje', area: 'Centar', country: 'MK' }))
      .toEqual({ near: '42.00,21.43', city: 'Skopje', area: 'Centar', country: 'MK', sort: 'nearest' });
    expect(agentsNearQuery({ city: 'Bar', country: 'ME' })).toMatchObject({ near: undefined, city: 'Bar', sort: 'nearest' });
    expect(agentsNearQuery({ country: 'ME' })).toEqual({});
  });

  it('reads only real map points', () => {
    expect(readPoint('42.00,21.43')).toEqual({ lat: 42, lng: 21.43 });
    for (const bad of ['', ',', '42', 'a,b', '91,0', '0,181', '1,2,3']) expect(readPoint(bad)).toBeNull();
  });

  it('asks the server for the place, and drops it with its order', () => {
    const near: AgentSearch = { ...SEARCH, near: { lat: 42, lng: 21.43 }, city: 'Skopje', area: 'Centar', country: 'MK', sort: 'nearest' };
    expect(Object.fromEntries(agentRequest(near, 1, 9))).toEqual({ sort: 'nearest', page: '1', limit: '9', near: '42.00,21.43', city: 'Skopje', area: 'Centar', country: 'MK' });
    expect(Object.fromEntries(agentRequest({ ...SEARCH, area: 'Centar' }, 1, 9))).toEqual({ sort: 'rating', page: '1', limit: '9' });
    expect([hasPlace(near), hasPlace(SEARCH), placeName(near)]).toEqual([true, false, 'Centar, Skopje']);
    expect(withoutPlace(near)).toEqual({ near: null, city: null, area: null, country: null, inCountry: null, inCity: null, sort: null });
    expect(withoutPlace({ ...near, sort: 'sales' })).not.toHaveProperty('sort');
  });
});
