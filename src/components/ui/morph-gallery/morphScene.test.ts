import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import type { MorphProgram } from './morphGl';

/** Photos "download" when the test says so. */
const downloads = new Map<string, () => void>();
vi.mock('./morphGl', () => ({
  fitCanvas: () => false,
  loadTextureImage: (src: string) =>
    new Promise((resolve) => downloads.set(src, () => resolve({ src, naturalWidth: 3, naturalHeight: 2 }))),
  uploadTexture: (_gl: unknown, img: { src: string }) => img.src,
  snapshotTexture: () => 'snapshot',
}));

import { createMorphScene } from './morphScene';

const DURATION = 100;
const sources = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

let now = 0;
let frame: FrameRequestCallback | null = null;

beforeEach(() => {
  now = 0;
  frame = null;
  downloads.clear();
  vi.spyOn(performance, 'now').mockImplementation(() => now);
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => ((frame = cb), 1));
  vi.stubGlobal('cancelAnimationFrame', () => undefined);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

/** A scene on a context that records what the last frame drew. */
const setup = () => {
  const drawn = { from: '', to: '', progress: 1 };
  const bound: string[] = [];
  let unit = 0;
  const gl = {
    TEXTURE0: 0,
    TEXTURE1: 1,
    activeTexture: (u: number) => (unit = u),
    bindTexture: (_target: number, tex: string) => (bound[unit] = tex),
    uniform1i: () => undefined,
    uniform2f: () => undefined,
    uniform1f: (name: string, value: number) => name === 'progress' && (drawn.progress = value),
    drawArrays: () => Object.assign(drawn, { from: bound[0], to: bound[1] }),
    deleteTexture: () => undefined,
  } as unknown as WebGLRenderingContext;
  const uniforms = new Proxy({}, { get: (_t, name) => name });
  const input = {
    sources,
    active: 0,
    loop: true,
    keepRadius: 2,
    tuning: { duration: DURATION, easing: (t: number) => t, noiseScale: 1, edge: 1, drift: 0, reduced: false },
  };
  const scene = createMorphScene(
    gl,
    { width: 30, height: 20 } as HTMLCanvasElement,
    { program: {}, buffer: null, uniforms } as unknown as MorphProgram,
    () => input,
    { onReady: () => undefined, onUnavailable: () => undefined },
  );
  return {
    drawn,
    go: (i: number) => {
      input.active = i;
      scene.show();
    },
  };
};

const tick = (at: number) => {
  now = at;
  const cb = frame;
  frame = null;
  cb?.(at);
};
const land = async (...srcs: string[]) => {
  srcs.forEach((src) => downloads.get(src)?.());
  await Promise.resolve();
  await Promise.resolve();
};
/** Shows photo a with its neighbours ready, and lets the scene come to rest. */
const settled = async () => {
  const s = setup();
  s.go(0);
  await land('a', 'b', 'c', 'g', 'h');
  for (let i = 0; i < 8; i += 1) tick(0);
  return s;
};

describe('morph scene', () => {
  it('dissolves from one photo to the next in the given time', async () => {
    const { drawn, go } = await settled();
    go(1);
    tick(1000);
    expect(drawn).toEqual({ from: 'a', to: 'b', progress: 0 });
    tick(1050);
    expect(drawn.progress).toBeCloseTo(0.5);
    tick(1100);
    expect(drawn).toEqual({ from: 'b', to: 'b', progress: 1 });
  });

  it.each([30, 70])('is not disturbed by a neighbour that finishes downloading mid-dissolve (%i ms in)', async (ms) => {
    const { drawn, go } = await settled();
    go(1);
    tick(1000);
    tick(1000 + ms);
    await land('d');
    tick(1000 + ms + 1);
    expect(drawn.from).toBe('a');
    expect(drawn.to).toBe('b');
    expect(drawn.progress).toBeCloseTo((ms + 1) / DURATION);
  });

  it('carries on from the frame on screen when interrupted', async () => {
    const { drawn, go } = await settled();
    go(1);
    tick(1000);
    tick(1040);
    go(2);
    tick(1041);
    expect(drawn).toEqual({ from: 'snapshot', to: 'c', progress: 0 });
    tick(1141);
    expect(drawn).toEqual({ from: 'c', to: 'c', progress: 1 });
  });

  it('waits on the current photo until the next one has downloaded', async () => {
    const { drawn, go } = await settled();
    go(4);
    tick(1000);
    expect(drawn.to).toBe('a');
    await land('e');
    tick(2000);
    expect(drawn).toEqual({ from: 'a', to: 'e', progress: 0 });
  });
});
