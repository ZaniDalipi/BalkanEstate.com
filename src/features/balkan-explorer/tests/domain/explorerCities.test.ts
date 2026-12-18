import { describe, expect, it } from 'vitest';
import { cityNodes, featuredCities, northSouthLinks, catalogueNames } from '../../domain/explorerCities';

describe('explorer cities', () => {
  const counts = new Map([['skopje', 70], ['ohrid', 20]]);
  const nodes = cityNodes('North Macedonia', counts);

  it('takes the cities from the app catalogue, ordered north to south', () => {
    expect(nodes.length).toBeGreaterThan(3);
    for (let i = 1; i < nodes.length; i += 1) expect(nodes[i].point.y).toBeGreaterThanOrEqual(nodes[i - 1].point.y);
    expect(nodes.find((n) => n.name === 'Skopje')?.listings).toBe(70);
  });

  it('knows no listings for a city the overviews did not mention', () => {
    expect(nodes.filter((n) => n.listings === 0).length).toBeGreaterThan(0);
  });

  it('links the cities that have listings, one curve to the next one south', () => {
    const featured = featuredCities(nodes, catalogueNames('North Macedonia'));
    expect(featured.map((n) => n.name).sort()).toEqual(['Ohrid', 'Skopje']);
    expect(northSouthLinks(featured)).toHaveLength(1);
  });

  it('falls back to the first few catalogue cities when none is known to have listings', () => {
    const none = cityNodes('Albania', new Map());
    expect(featuredCities(none, catalogueNames('Albania'))).toHaveLength(5);
  });

  it('has no cities for an unknown country', () => {
    expect(cityNodes('Narnia', new Map())).toEqual([]);
  });
});
