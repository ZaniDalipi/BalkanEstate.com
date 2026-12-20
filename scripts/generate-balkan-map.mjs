/**
 * Builds src/features/balkan-explorer/data/balkanMapGeometry.generated.ts.
 *
 * Source: Natural Earth 1:10m admin-0 countries (public domain), as the
 * `world-atlas` TopoJSON package redistributes it. Kosovo is its own feature
 * there, matching the app's ten-country list. The packages are NOT app
 * dependencies; install them somewhere temporary and point the script at it:
 *
 *   mkdir /tmp/atlas && cd /tmp/atlas && npm i world-atlas@2 topojson-client
 *   node scripts/generate-balkan-map.mjs /tmp/atlas
 *
 * The output holds, in one projected 1000-wide coordinate space (the Mercator
 * in domain/mapProjection.ts, which this script mirrors):
 *   - one outline path per supported country,
 *   - one merged outline for the neighbouring countries (context),
 *   - the dotted land pattern as run-length rows, per group,
 *   - a label anchor per country (pole of inaccessibility).
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const atlasDir = path.resolve(process.argv[2] ?? '.');
const require = createRequire(path.join(atlasDir, 'noop.js'));
const topo = require('topojson-client');
const world = JSON.parse(fs.readFileSync(path.join(atlasDir, 'node_modules/world-atlas/countries-10m.json'), 'utf8'));

// Keep in step with REGION in domain/mapProjection.ts.
const REGION = { west: 12.9, east: 29.9, south: 34.6, north: 48.6 };
const WIDTH = 1000;
const DOT_STEP = 10.5;

const SUPPORTED = {
  Albania: 'AL', 'Bosnia and Herz.': 'BA', Bulgaria: 'BG', Croatia: 'HR', Greece: 'GR',
  Kosovo: 'XK', Montenegro: 'ME', Macedonia: 'MK', Romania: 'RO', Serbia: 'RS',
};

const merc = (lat) => Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360));
const yTop = merc(REGION.north);
const yBottom = merc(REGION.south);
const scale = WIDTH / ((REGION.east - REGION.west) * (Math.PI / 180));
const HEIGHT = Math.round((yTop - yBottom) * scale);
const project = ([lng, lat]) => [(lng - REGION.west) * (Math.PI / 180) * scale, (yTop - merc(lat)) * scale];

// Sutherland–Hodgman against an expanded lon/lat rectangle (margin keeps the cut outside the view).
function clipRing(ring, box) {
  const edges = [
    (p) => p[0] >= box.west, (p) => p[0] <= box.east, (p) => p[1] >= box.south, (p) => p[1] <= box.north,
  ];
  const cross = [
    (a, b) => [box.west, a[1] + ((b[1] - a[1]) * (box.west - a[0])) / (b[0] - a[0])],
    (a, b) => [box.east, a[1] + ((b[1] - a[1]) * (box.east - a[0])) / (b[0] - a[0])],
    (a, b) => [a[0] + ((b[0] - a[0]) * (box.south - a[1])) / (b[1] - a[1]), box.south],
    (a, b) => [a[0] + ((b[0] - a[0]) * (box.north - a[1])) / (b[1] - a[1]), box.north],
  ];
  let out = ring;
  for (let e = 0; e < 4 && out.length; e += 1) {
    const input = out; out = [];
    for (let i = 0; i < input.length; i += 1) {
      const cur = input[i]; const prev = input[(i + input.length - 1) % input.length];
      if (edges[e](cur)) { if (!edges[e](prev)) out.push(cross[e](prev, cur)); out.push(cur); }
      else if (edges[e](prev)) out.push(cross[e](prev, cur));
    }
  }
  return out;
}

function simplify(points, tol) {
  if (points.length < 4) return points;
  const keep = new Uint8Array(points.length); keep[0] = 1; keep[points.length - 1] = 1;
  const stack = [[0, points.length - 1]];
  const sq = tol * tol;
  while (stack.length) {
    const [a, b] = stack.pop(); let max = 0; let idx = -1;
    const [ax, ay] = points[a]; const [bx, by] = points[b];
    const dx = bx - ax; const dy = by - ay; const len = dx * dx + dy * dy;
    for (let i = a + 1; i < b; i += 1) {
      const [px, py] = points[i];
      let t = len ? ((px - ax) * dx + (py - ay) * dy) / len : 0; t = Math.max(0, Math.min(1, t));
      const d = (px - ax - t * dx) ** 2 + (py - ay - t * dy) ** 2;
      if (d > max) { max = d; idx = i; }
    }
    if (max > sq && idx > 0) { keep[idx] = 1; stack.push([a, idx], [idx, b]); }
  }
  return points.filter((_, i) => keep[i]);
}

const area = (r) => { let s = 0; for (let i = 0; i < r.length; i += 1) { const [x1, y1] = r[i]; const [x2, y2] = r[(i + 1) % r.length]; s += x1 * y2 - x2 * y1; } return s / 2; };
const inRing = (x, y, r) => { let inside = false; for (let i = 0, j = r.length - 1; i < r.length; j = i, i += 1) { const [xi, yi] = r[i]; const [xj, yj] = r[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside; } return inside; };
const fmt = (n) => { const s = (Math.round(n * 10) / 10).toString(); return s.replace(/^(-?)0\./, '$1.'); };

function ringsOf(geometry) {
  const polys = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
  return polys; // [polygon][ring][point]
}

function projectPolys(geometry, tol, minArea) {
  const margin = 1.5;
  const box = { west: REGION.west - margin, east: REGION.east + margin, south: REGION.south - margin, north: REGION.north + margin };
  const out = [];
  for (const poly of ringsOf(geometry)) {
    const rings = [];
    poly.forEach((ring, k) => {
      const clipped = clipRing(ring, box);
      if (clipped.length < 3) return;
      const pts = simplify(clipped.map(project), tol);
      if (pts.length < 3 || (Math.abs(area(pts)) < minArea && k === 0)) return;
      rings.push(pts);
    });
    if (rings.length && Math.abs(area(rings[0])) >= minArea) out.push(rings);
  }
  return out;
}

function toPath(polys) {
  let d = '';
  for (const rings of polys) for (const ring of rings) {
    let px = 0; let py = 0;
    ring.forEach(([x, y], i) => {
      const rx = Math.round(x * 10) / 10; const ry = Math.round(y * 10) / 10;
      d += i === 0 ? `M${fmt(rx)} ${fmt(ry)}` : `l${fmt(rx - px)} ${fmt(ry - py)}`;
      px = rx; py = ry;
    });
    d += 'z';
  }
  return d;
}

function pole(polys) {
  let best = polys[0]; for (const p of polys) if (Math.abs(area(p[0])) > Math.abs(area(best[0]))) best = p;
  const xs = best[0].map((p) => p[0]); const ys = best[0].map((p) => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const dist = (x, y) => { let m = Infinity; for (const r of best) for (let i = 0; i < r.length; i += 1) { const [ax, ay] = r[i]; const [bx, by] = r[(i + 1) % r.length]; const dx = bx - ax; const dy = by - ay; const l = dx * dx + dy * dy; let t = l ? ((x - ax) * dx + (y - ay) * dy) / l : 0; t = Math.max(0, Math.min(1, t)); m = Math.min(m, Math.hypot(x - ax - t * dx, y - ay - t * dy)); } return m; };
  const inside = (x, y) => inRing(x, y, best[0]) && !best.slice(1).some((h) => inRing(x, y, h));
  let bx = 0; let by = 0; let bd = -1;
  const search = (xa, xb, ya, yb, step) => { for (let x = xa; x <= xb; x += step) for (let y = ya; y <= yb; y += step) if (inside(x, y)) { const d = dist(x, y); if (d > bd) { bd = d; bx = x; by = y; } } };
  search(x0, x1, y0, y1, 3); search(bx - 4, bx + 4, by - 4, by + 4, 0.4);
  return [Math.round(bx * 10) / 10, Math.round(by * 10) / 10];
}

const fc = topo.feature(world, world.objects.countries);
const supported = {}; const contextPolys = [];
for (const f of fc.features) {
  const code = SUPPORTED[f.properties.name];
  const tol = code ? 0.45 : 0.9;
  const polys = projectPolys(f.geometry, tol, code ? 1.2 : 4);
  if (!polys.length) continue;
  if (code) supported[code] = polys; else contextPolys.push(...polys);
}
if (Object.keys(supported).length !== 10) throw new Error(`Expected 10 countries, got ${Object.keys(supported)}`);

// Dots: a grid, each cell owned by the country (or context) polygon that holds it.
const owners = [...Object.entries(supported), ['ctx', contextPolys]];
const cols = Math.floor(WIDTH / DOT_STEP); const rows = Math.floor(HEIGHT / DOT_STEP);
const dots = Object.fromEntries(owners.map(([k]) => [k, []]));
for (let r = 0; r < rows; r += 1) {
  const y = (r + 0.5) * DOT_STEP; const runs = Object.fromEntries(owners.map(([k]) => [k, []]));
  for (let c = 0; c < cols; c += 1) {
    const x = (c + 0.5) * DOT_STEP;
    for (const [key, polys] of owners) {
      if (polys.some((p) => inRing(x, y, p[0]) && !p.slice(1).some((h) => inRing(x, y, h)))) {
        const list = runs[key]; const last = list[list.length - 1];
        if (last && last[0] + last[1] === c) last[1] += 1; else list.push([c, 1]);
        break;
      }
    }
  }
  for (const [key] of owners) for (const [c, n] of runs[key]) dots[key].push(r, c, n);
}

const geometry = {
  width: WIDTH, height: HEIGHT, dotStep: DOT_STEP,
  countries: Object.fromEntries(Object.entries(supported).map(([code, polys]) => [code, { d: toPath(polys), anchor: pole(polys) }])),
  context: toPath(contextPolys),
  dots,
};
const header = `/* eslint-disable */\n// GENERATED by scripts/generate-balkan-map.mjs from Natural Earth 1:10m (public domain). Do not edit.\n`;
const types = `export interface BalkanMapGeometry {
  width: number;
  height: number;
  dotStep: number;
  /** Outline path and label anchor per ISO code. */
  countries: Record<string, { d: string; anchor: [number, number] }>;
  /** Merged outline of the neighbouring countries. */
  context: string;
  /** Dotted land as [row, firstColumn, count] triples, per ISO code (and 'ctx' for the neighbours). */
  dots: Record<string, number[]>;
}
`;
const body = `${types}\nexport const BALKAN_MAP_GEOMETRY: BalkanMapGeometry = ${JSON.stringify(geometry)};\n`;
const out = path.resolve('src/features/balkan-explorer/data/balkanMapGeometry.generated.ts');
fs.writeFileSync(out, header + body);
const dotCount = Object.values(dots).reduce((n, a) => n + a.reduce((s, _, i) => (i % 3 === 2 ? s + a[i] : s), 0), 0);
console.log({ HEIGHT, bytes: (header + body).length, dotCount, anchors: Object.fromEntries(Object.entries(geometry.countries).map(([k, v]) => [k, v.anchor])) });
