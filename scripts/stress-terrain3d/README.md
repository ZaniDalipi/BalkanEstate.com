# 3D terrain stress tests

Stress scripts for the 3D terrain view (`Terrain3DDialog`) on an emulated phone (iPhone 13).
They need the Vite dev server (`npm run dev`) and serve `terrain3d.html` from it: a page that opens the
real dialog on a synthetic plot, with no backend (the ground grid and buildings are put in the query cache).

```bash
node scripts/stress-terrain3d/contexts.cjs 25        # open/close 25× and count WebGL contexts; warns if they pile up
node scripts/stress-terrain3d/stress.cjs 15 3000     # 15 open/orbit/toggle/close cycles with 3000 buildings: heap, contexts, errors
node scripts/stress-terrain3d/stretch.cjs 3000       # main-thread long tasks while changing the height stretch (CPU 4× slower)
```

Set `CHROMIUM_PATH` to use a Chromium other than Playwright's own. Without a Google Maps key the dialog shows the
three.js model; Google's photorealistic 3D map is not covered. In a headless browser WebGL is drawn in software,
so frame rates and long tasks there are far worse than on a real phone: compare runs with each other, not with a phone.
