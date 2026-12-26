/**
 * The morph gallery's render state, outside React: which photos hold textures,
 * what is on screen, and the dissolve in flight. React tells it what to show
 * through `show()`; it draws only while something is moving.
 */

import { driftDirection, easeInOutQuint, textureWindow, wrapIndex } from './morphMath';
import { fitCanvas, type MorphProgram } from './morphGl';
import { createTextureStore, type PhotoTexture } from './morphTextures';

/** Texture key of the half-finished frame a dissolve was interrupted at. */
const FROZEN_FRAME = 'frozen-frame';

export interface MorphTuning {
  duration: number;
  /** Pace of the dissolve. Default: quintic in-out. */
  easing?: (t: number) => number;
  noiseScale: number;
  edge: number;
  drift: number;
  reduced: boolean;
}

export interface MorphSceneInput {
  sources: string[];
  active: number;
  loop: boolean;
  /** How many photos either side of the visible one keep a texture. */
  keepRadius: number;
  tuning: MorphTuning;
  /** Per photo: fill the frame (true) or show it whole (false). Default: fill. */
  shouldCover?: (imgAspect: number, frameAspect: number) => boolean;
}

export interface MorphSceneCallbacks {
  /** The first photo is on the canvas. */
  onReady: () => void;
  /** A photo could not be textured (no CORS, broken URL, refused upload). */
  onUnavailable: () => void;
}

export interface MorphScene {
  show: () => void;
  redraw: () => void;
  dispose: () => void;
}

export const createMorphScene = (
  gl: WebGLRenderingContext,
  canvas: HTMLCanvasElement,
  prog: MorphProgram,
  read: () => MorphSceneInput,
  cb: MorphSceneCallbacks,
): MorphScene => {
  let dead = false;
  let raf = 0;
  let shown = false;
  let target = '';
  let from = '';
  let to = '';
  let progress = 1;
  /** Null until the dissolve's first frame, so a slow start never skips its beginning. */
  let startedAt: number | null = null;
  let direction: 1 | -1 = 1;

  // A photo we cannot texture would leave a hole in the gallery, and showing a
  // neighbour in its place shows the wrong room. Hand the whole gallery back to
  // the caller's non-WebGL version instead.
  const fail = () => {
    if (dead) return;
    dead = true;
    cancelAnimationFrame(raf);
    cb.onUnavailable();
  };

  const store = createTextureStore(gl, {
    onDownloaded: () => {
      if (dead) return;
      advance();
      evict();
      schedule();
    },
    onFailed: fail,
  });

  /** Srcs that should hold a texture: the window round the active photo. */
  const wanted = (): string[] => {
    const { sources, active, loop, keepRadius } = read();
    return textureWindow(active, sources.length, loop, keepRadius).map((i) => sources[i]);
  };

  const evict = () => store.keepOnly([...wanted(), from, to]);

  /** Starts (or queues, until its photo has downloaded) the dissolve to `target`. */
  function advance() {
    // Already there or on its way. Downloads of neighbours land mid-dissolve
    // and call this too; they must not disturb it.
    if (shown && target === to) return;
    if (!store.upload(target)) return;
    if (!shown) {
      shown = true;
      from = to = target;
      cb.onReady();
      return;
    }
    const { sources, loop } = read();
    const a = sources.indexOf(to);
    const b = sources.indexOf(target);
    // Interrupted mid-dissolve: carry on from exactly what is on screen.
    if (progress < 1 && draw()) {
      store.snapshot(FROZEN_FRAME, canvas);
      from = FROZEN_FRAME;
    } else {
      from = to;
    }
    direction = a < 0 || b < 0 ? 1 : driftDirection(a, b, sources.length, loop);
    to = target;
    progress = 0;
    startedAt = null;
  }

  /** Draws one frame. True while a dissolve is still running. */
  function draw(): boolean {
    const { tuning, shouldCover } = read();
    if (progress < 1) {
      const span = tuning.reduced ? 0 : Math.max(tuning.duration, 1);
      startedAt ??= performance.now();
      const raw = span === 0 ? 1 : (performance.now() - startedAt) / span;
      progress = raw >= 1 ? 1 : (tuning.easing ?? easeInOutQuint)(raw);
      if (progress >= 1) from = to;
    }
    const a = store.get(from);
    const b = store.get(to);
    if (!a || !b) return false;

    const u = prog.uniforms;
    const frameAspect = canvas.width / Math.max(canvas.height, 1);
    const contain = (t: PhotoTexture) => (shouldCover && !shouldCover(t.aspect, frameAspect) ? 1 : 0);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, a.tex);
    gl.uniform1i(u.from, 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, b.tex);
    gl.uniform1i(u.to, 1);
    gl.uniform1f(u.progress, progress);
    gl.uniform2f(u.resolution, canvas.width, canvas.height);
    gl.uniform1f(u.fromAspect, a.aspect);
    gl.uniform1f(u.toAspect, b.aspect);
    gl.uniform1f(u.fromContain, contain(a));
    gl.uniform1f(u.toContain, contain(b));
    gl.uniform1f(u.scale, tuning.noiseScale);
    gl.uniform1f(u.direction, direction);
    gl.uniform1f(u.edge, Math.max(tuning.edge, 0.001));
    gl.uniform1f(u.drift, tuning.drift);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    return progress < 1;
  }

  // Draws on demand, never on an idle loop: the fbm pass is the heaviest thing
  // on the page, and a still photo needs no frames at all.
  function schedule() {
    if (raf || dead) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      if (dead) return;
      fitCanvas(gl, canvas);
      if (draw()) {
        schedule();
        return;
      }
      // At rest: free what the dissolve needed, then upload what came in
      // meanwhile, one photo per frame.
      evict();
      if (store.uploadNext()) schedule();
    });
  }

  return {
    show: () => {
      if (dead) return;
      const { sources, active, loop } = read();
      if (sources.length === 0) return;
      target = sources[wrapIndex(active, sources.length, loop)];
      store.request(wanted());
      advance();
      evict();
      schedule();
    },
    redraw: schedule,
    dispose: () => {
      dead = true;
      cancelAnimationFrame(raf);
      store.dispose();
      if (prog.buffer) gl.deleteBuffer(prog.buffer);
      gl.deleteProgram(prog.program);
    },
  };
};
