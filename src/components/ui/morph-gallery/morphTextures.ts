/**
 * The photos of the morph gallery as GPU textures: downloaded early, uploaded
 * when the scene says so. The two steps are separate because an upload blocks
 * the main thread for several frames, so it must not land mid-dissolve.
 */

import { loadTextureImage, snapshotTexture, uploadTexture } from './morphGl';

export interface PhotoTexture {
  tex: WebGLTexture;
  aspect: number;
}

export interface TextureStoreCallbacks {
  /** A photo has downloaded and waits to be uploaded. */
  onDownloaded: () => void;
  /** A photo could not be textured (no CORS, broken URL, refused upload). */
  onFailed: () => void;
}

export interface TextureStore {
  get: (key: string) => PhotoTexture | undefined;
  /** Starts downloading the photos not yet held. */
  request: (srcs: string[]) => void;
  /** Makes sure this photo has a texture, uploading it now if it has downloaded. */
  upload: (src: string) => boolean;
  /** Uploads one waiting photo. True while more are waiting. */
  uploadNext: () => boolean;
  /** Stores the frame on the canvas as a texture of its own. */
  snapshot: (key: string, canvas: HTMLCanvasElement) => void;
  /** Frees everything not listed. */
  keepOnly: (keys: string[]) => void;
  dispose: () => void;
}

export const createTextureStore = (gl: WebGLRenderingContext, cb: TextureStoreCallbacks): TextureStore => {
  const textures = new Map<string, PhotoTexture>();
  const waiting = new Map<string, HTMLImageElement>();
  const loading = new Set<string>();
  let disposed = false;

  const put = (key: string, texture: PhotoTexture) => {
    const old = textures.get(key);
    textures.set(key, texture);
    if (old) gl.deleteTexture(old.tex);
  };

  const upload = (src: string): boolean => {
    const img = waiting.get(src);
    if (!img) return textures.has(src);
    waiting.delete(src);
    try {
      put(src, { tex: uploadTexture(gl, img), aspect: img.naturalWidth / Math.max(img.naturalHeight, 1) });
      return true;
    } catch {
      cb.onFailed();
      return false;
    }
  };

  return {
    get: (key) => textures.get(key),
    request: (srcs) => {
      for (const src of srcs) {
        if (!src || textures.has(src) || waiting.has(src) || loading.has(src)) continue;
        loading.add(src);
        loadTextureImage(src).then(
          (img) => {
            loading.delete(src);
            if (disposed) return;
            waiting.set(src, img);
            cb.onDownloaded();
          },
          () => {
            loading.delete(src);
            if (!disposed) cb.onFailed();
          },
        );
      }
    },
    upload,
    uploadNext: () => {
      const next = waiting.keys().next();
      if (!next.done) upload(next.value);
      return waiting.size > 0;
    },
    snapshot: (key, canvas) =>
      put(key, { tex: snapshotTexture(gl, canvas), aspect: canvas.width / Math.max(canvas.height, 1) }),
    keepOnly: (keys) => {
      const keep = new Set(keys);
      for (const src of waiting.keys()) if (!keep.has(src)) waiting.delete(src);
      for (const [key, t] of textures) {
        if (keep.has(key)) continue;
        gl.deleteTexture(t.tex);
        textures.delete(key);
      }
    },
    dispose: () => {
      disposed = true;
      waiting.clear();
      for (const t of textures.values()) gl.deleteTexture(t.tex);
      textures.clear();
    },
  };
};
