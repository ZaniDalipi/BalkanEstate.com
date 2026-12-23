import { chooseGrid, joinOverlapping, snapToGrid, type MapGroup } from '../domain/mapGrid';

const at = (lat: number, lng: number, count: number): MapGroup => ({ lat, lng, count, south: lat, west: lng, north: lat, east: lng });

describe('map grid', () => {
  it('halves the cells with each zoom level', () => {
    expect(chooseGrid(8).lng * 2).toBeCloseTo(chooseGrid(7).lng);
    expect(chooseGrid(7.4).zoom).toBe(7);
  });

  it('keeps the number of cells bounded, whatever is asked for', () => {
    expect(chooseGrid(99, { south: 41, west: 19, north: 41.05, east: 19.05 }).zoom).toBe(15);
    expect(chooseGrid(15).zoom).toBeLessThan(10);
    expect(chooseGrid(15, { south: -90, west: -180, north: 90, east: 180 }).zoom).toBeLessThan(7);
    expect(chooseGrid(-5).zoom).toBe(3);
  });

  it('grows an area to whole cells, the same ones wherever the view starts', () => {
    const grid = chooseGrid(8);
    const a = snapToGrid({ south: 41.1, west: 19.1, north: 42, east: 20 }, grid);
    expect(a.south).toBeLessThanOrEqual(41.1);
    expect(a.east).toBeGreaterThanOrEqual(20);
    expect(snapToGrid({ south: 41.1001, west: 19.1001, north: 42, east: 20 }, grid)).toEqual(a);
  });

  it('joins groups that would overlap and loses no listing', () => {
    const groups = [at(41, 19, 3), at(41.01, 19.01, 40), at(45, 25, 7)];
    const joined = joinOverlapping(groups, 7);
    expect(joined.map((g) => g.count).sort()).toEqual([43, 7]);
    expect(joined[0]).toMatchObject({ lat: 41.01, south: 41, north: 41.01 });
    expect(joinOverlapping(groups, 15)).toHaveLength(3);
  });
});
