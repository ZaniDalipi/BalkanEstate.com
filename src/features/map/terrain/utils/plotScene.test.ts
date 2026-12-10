import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { analyzeTerrain } from './analyzeTerrain';
import type { Building } from './buildingFootprints';
import { surfaceMesh } from './plotModel';
import { createPlotScene } from './plotScene';
import { makeGrid, wholeGrid } from './testGrid';

const picture = () => {
  const c = document.createElement('canvas');
  c.width = 4;
  c.height = 4;
  return c;
};

function scene() {
  const plot = makeGrid(12, 12, (r, c) => 300 + r * 2 + Math.sin(c / 2) * 3, 10);
  const result = analyzeTerrain(plot, wholeGrid(plot));
  if (!result.ok) throw new Error('analysis failed');
  const ground = makeGrid(30, 30, (r, c) => 280 + r * 1.5 + Math.cos(c / 3) * 6, 10);
  const s = createPlotScene(ground, result.value, { ground: picture(), plot: picture() }, 2, 1);
  const [surface] = s.scene.children.filter((o): o is THREE.Mesh => o instanceof THREE.Mesh);
  const mid = { lat: (ground.north + ground.south) / 2, lng: (ground.west + ground.east) / 2 };
  const d = 0.0001;
  const house: Building = {
    ring: [mid, { lat: mid.lat + d, lng: mid.lng }, { lat: mid.lat + d, lng: mid.lng + d }, { lat: mid.lat, lng: mid.lng + d }],
    heightM: 8,
    measured: true,
  };
  return { s, surface, house, ground };
}

const ys = (mesh: THREE.Mesh) => {
  const xyz = mesh.geometry.getAttribute('position').array;
  return Array.from({ length: xyz.length / 3 }, (_, i) => xyz[i * 3 + 1]);
};

describe('createPlotScene setStretch', () => {
  it('puts the ground where a freshly built mesh at that stretch would be', () => {
    const { s, surface } = scene();
    s.setStretch(5);
    const fresh = surfaceMesh(s.terrain, 5).positions;
    ys(surface).forEach((y, i) => expect(y).toBeCloseTo(fresh[i * 3 + 1], 5));
  });

  it('hides the buildings mid-animation and stands them back up once it settles', () => {
    const { s, house } = scene();
    s.setBuildings([house]);
    const layer = s.scene.children.find((o) => o instanceof THREE.Group && !(o instanceof THREE.Mesh) && o.children.length === 2);
    expect(layer?.visible).toBe(true);
    s.setStretch(3, false);
    expect(layer?.visible).toBe(false);
    s.setStretch(3, true);
    expect(layer?.visible).toBe(true);
  });

  it('keeps the shading mid-animation and redoes it once settled', () => {
    const { s, surface } = scene();
    s.setStretch(1);
    const normals = () => Array.from(surface.geometry.getAttribute('normal').array);
    const flat = normals();
    s.setStretch(5, false);
    expect(normals()).toEqual(flat);
    s.setStretch(5, true);
    expect(normals()).not.toEqual(flat);
  });
});
