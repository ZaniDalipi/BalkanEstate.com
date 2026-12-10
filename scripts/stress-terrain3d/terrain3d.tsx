import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import '@/src/i18n';
import Terrain3DDialog from '@/src/features/map/terrain/components/view3d/Terrain3DDialog';
import { analyzeTerrain } from '@/src/features/map/terrain/utils/analyzeTerrain';
import { makeGrid, wholeGrid } from '@/src/features/map/terrain/utils/testGrid';
import { surroundingsBounds, buildingsArea } from '@/src/features/map/terrain/utils/surroundings';
import { terrainKeys } from '@/src/shared/query/queryKeys';
import type { Building } from '@/src/features/map/terrain/utils/buildingFootprints';

/** Opens the real 3D terrain dialog on a synthetic plot, with a 100×100 ground grid and N buildings (?buildings=N), for the stress scripts beside it. */
const qc = new QueryClient();
const plot = makeGrid(40, 40, (r, c) => 300 + r * 1.5 + Math.sin(c / 4) * 6, 10);
const res = analyzeTerrain(plot, wholeGrid(plot));
if (!res.ok) throw new Error('analysis failed');
const analysis = res.value;
const polygon = wholeGrid(plot);

// Ground: a 100×100 grid (the server's MAX_CELLS) over the surroundings box.
const b = surroundingsBounds(plot);
const rows = 100, cols = 100;
const ground = { ...b, rows, cols, cellSizeM: 20, elevations: Array.from({ length: rows * cols }, (_, i) => 280 + Math.sin(i / 37) * 30 + (Math.floor(i / cols)) * 0.8) };
qc.setQueryData(terrainKeys.grid(b), { grid: ground, source: { name: 'x', resolutionM: 30 } });

// Buildings: a dense town (N set from the URL).
const N = Number(new URLSearchParams(location.search).get('buildings') ?? '3000');
const area = buildingsArea(plot, ground);
const bs: Building[] = [];
for (let i = 0; i < N; i++) {
  const lat = area.south + Math.random() * (area.north - area.south);
  const lng = area.west + Math.random() * (area.east - area.west);
  const d = 0.00006;
  bs.push({ ring: [{ lat, lng }, { lat: lat + d, lng }, { lat: lat + d, lng: lng + d * 1.3 }, { lat: lat + d * 0.4, lng: lng + d * 1.6 }, { lat, lng: lng + d * 1.3 }], heightM: 5 + Math.random() * 20, measured: true });
}
qc.setQueryData(terrainKeys.buildings(area), bs);

const App = () => {
  const [open, setOpen] = useState(false);
  (window as unknown as { __toggle: (v: boolean) => void }).__toggle = setOpen;
  return <div><button id="open" onClick={() => setOpen(true)}>open</button>{open && <Terrain3DDialog analysis={analysis} polygon={polygon} onClose={() => setOpen(false)} />}</div>;
};
createRoot(document.getElementById('root')!).render(<QueryClientProvider client={qc}><App /></QueryClientProvider>);
