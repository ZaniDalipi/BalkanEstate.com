/**
 * Draws a panorama as seen from its middle. One rectangle covers the screen
 * and each pixel looks up the direction it faces in the unrolled sphere, so
 * no 3D library is needed. Two pictures can be mixed: walking to another room
 * fades from one to the other.
 */
import { viewExtent, type Look } from '../../domain/sphere';

const VERTEX = `
attribute vec2 a_pos;
varying vec2 v_pos;
void main() { v_pos = a_pos; gl_Position = vec4(a_pos, 0.0, 1.0); }`;

const FRAGMENT = `
precision highp float;
varying vec2 v_pos;
uniform vec2 u_extent;
uniform float u_pitch;
uniform vec2 u_turn;
uniform float u_mix;
uniform sampler2D u_from;
uniform sampler2D u_to;
const float PI = 3.141592653589793;
vec4 look(sampler2D picture, float turn, float lon, float lat) {
  return texture2D(picture, vec2(fract(0.5 + (lon + turn) / (2.0 * PI)), 0.5 - lat / PI));
}
void main() {
  vec3 ray = normalize(vec3(v_pos * u_extent, 1.0));
  float s = sin(u_pitch);
  float c = cos(u_pitch);
  float up = ray.y * c + ray.z * s;
  float ahead = ray.z * c - ray.y * s;
  float lon = atan(ray.x, ahead);
  float lat = asin(clamp(up, -1.0, 1.0));
  gl_FragColor = mix(look(u_from, u_turn.x, lon, lat), look(u_to, u_turn.y, lon, lat), u_mix);
}`;

const UNIFORMS = ['extent', 'pitch', 'turn', 'mix', 'from', 'to'] as const;
type Uniforms = Record<(typeof UNIFORMS)[number], WebGLUniformLocation | null>;

/** One picture on the graphics card, and the compass direction of its middle. */
interface Slide {
  texture: WebGLTexture;
  center: number;
}

export interface PanoramaRenderer {
  /** Match the canvas to its size on the page. */
  resize: (width: number, height: number, pixelRatio: number) => void;
  /** Put another room's picture on top, invisible until `mix` brings it in. `shift` turns the room being left. */
  enter: (picture: HTMLImageElement, center: number, shift: number) => void;
  /** Swap the current room's picture for a sharper one. */
  sharpen: (picture: HTMLImageElement) => void;
  /** 0: the room being left; 1: the current one. */
  mix: (share: number) => void;
  draw: (look: Look) => void;
  dispose: () => void;
}

const compile = (gl: WebGLRenderingContext): WebGLProgram | null => {
  const program = gl.createProgram();
  if (!program) return null;
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  return gl.getProgramParameter(program, gl.LINK_STATUS) ? program : null;
};

/** The picture itself, or a smaller copy when it is wider than this device can hold. */
const fitting = (picture: HTMLImageElement, max: number): HTMLImageElement | HTMLCanvasElement => {
  if (picture.naturalWidth <= max) return picture;
  const canvas = document.createElement('canvas');
  canvas.width = max;
  canvas.height = Math.round((max * picture.naturalHeight) / picture.naturalWidth);
  canvas.getContext('2d')?.drawImage(picture, 0, 0, canvas.width, canvas.height);
  return canvas;
};

/** Phones have little graphics memory; beyond this width they would show no more detail anyway. */
const TOUCH_MAX = 4096;

/** Null when the browser has no WebGL. */
export const createPanoramaRenderer = (canvas: HTMLCanvasElement): PanoramaRenderer | null => {
  const gl = canvas.getContext('webgl', { antialias: false, depth: false, alpha: false });
  const program = gl && compile(gl);
  if (!gl || !program) return null;
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.useProgram(program);
  const position = gl.getAttribLocation(program, 'a_pos');
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  const u = Object.fromEntries(UNIFORMS.map((name) => [name, gl.getUniformLocation(program, `u_${name}`)])) as Uniforms;
  gl.uniform1i(u.from, 0);
  gl.uniform1i(u.to, 1);
  const touch = typeof window !== 'undefined' && !!window.matchMedia?.('(pointer: coarse)').matches;
  const maxWidth = Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE) as number, touch ? TOUCH_MAX : Infinity);

  let size = { width: 1, height: 1 };
  let from: Slide | null = null;
  let to: Slide | null = null;
  let share = 1;

  const upload = (picture: HTMLImageElement): WebGLTexture => {
    const texture = gl.createTexture() as WebGLTexture;
    gl.bindTexture(gl.TEXTURE_2D, texture);
    // Not a power of two wide: no mipmaps, no repeating (the shader wraps round itself).
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, fitting(picture, maxWidth));
    return texture;
  };
  const toRad = Math.PI / 180;

  return {
    resize(width, height, pixelRatio) {
      size = { width, height };
      canvas.width = Math.max(1, Math.round(width * pixelRatio));
      canvas.height = Math.max(1, Math.round(height * pixelRatio));
      gl.viewport(0, 0, canvas.width, canvas.height);
    },
    enter(picture, center, shift) {
      const texture = upload(picture);
      if (from) gl.deleteTexture(from.texture);
      from = to && { ...to, center: to.center + shift };
      to = { texture, center };
      share = from ? 0 : 1;
    },
    sharpen(picture) {
      if (!to) return;
      const texture = upload(picture);
      gl.deleteTexture(to.texture);
      to = { ...to, texture };
    },
    mix(next) {
      share = next;
      if (share >= 1 && from) {
        gl.deleteTexture(from.texture);
        from = null;
      }
    },
    draw(look) {
      if (!to) return;
      const extent = viewExtent(look.fov, size.width, size.height);
      const under = from ?? to;
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, under.texture);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, to.texture);
      gl.uniform2f(u.extent, extent.x, extent.y);
      gl.uniform1f(u.pitch, look.pitch * toRad);
      gl.uniform2f(u.turn, (look.heading - under.center) * toRad, (look.heading - to.center) * toRad);
      gl.uniform1f(u.mix, share);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
    dispose() {
      for (const slide of [from, to]) if (slide) gl.deleteTexture(slide.texture);
      from = null;
      to = null;
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    },
  };
};
