/**
 * The listing photo editor's rules: the pen colours, the photo's load URL,
 * fitting the photo in the frame, and where a pointer is on the photo.
 */

export type EditorPoint = { x: number; y: number };
export type EditorPath = { points: EditorPoint[]; color: string; lineWidth: number };

/** The pen colours (the first four are the phone's swatches). */
export const EDITOR_COLOR_PRESETS = ['#FF0000', '#00FF00', '#0000FF', '#FFFF00', '#FF00FF', '#FFFFFF'];

/**
 * The photo URL with a cache-busting parameter: a service worker's cached
 * copy can be an opaque response, which taints the canvas so it cannot be
 * exported; a fresh fetch comes with the CORS headers.
 */
export const cacheBustedUrl = (url: string, now: number) => `${url}${url.includes('?') ? '&' : '?'}_cb=${now}`;

/** The zoom and offset that show the whole photo in the frame at 95%, centred. */
export const fitPhoto = (frame: { width: number; height: number }, photo: { width: number; height: number }) => {
  const zoom = Math.min(frame.width / photo.width, frame.height / photo.height) * 0.95;
  return {
    zoom,
    offset: { x: (frame.width - photo.width * zoom) / 2, y: (frame.height - photo.height * zoom) / 2 },
  };
};

/** A pointer position on the screen, in the photo's own pixels. */
export const toPhotoPoint = (
  client: EditorPoint, canvasTopLeft: { left: number; top: number }, offset: EditorPoint, zoom: number,
): EditorPoint => ({
  x: (client.x - canvasTopLeft.left - offset.x) / zoom,
  y: (client.y - canvasTopLeft.top - offset.y) / zoom,
});
