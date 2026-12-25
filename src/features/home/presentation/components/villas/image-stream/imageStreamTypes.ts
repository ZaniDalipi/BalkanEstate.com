import type * as React from "react";
import type { CorridorPath } from "../../../../domain/imageCorridor";

export type StreamImage = {
  src: string;
  /** Only used if you drop the decorative treatment; the corridor is aria-hidden. */
  alt?: string;
  /** Announced on the card's button when `onImageSelect` makes the rails interactive. */
  label?: string;
  /** Short name printed on the card face — the place, not the full sentence. */
  caption?: string;
  /** Secondary line under the caption, e.g. the country. */
  sublabel?: string;
  /**
   * LOCAL ADDITION: photo credit, printed small under the name.
   *
   * Stock libraries require the photographer to be named wherever the picture
   * is shown, so this belongs on the card itself rather than in a single line
   * for the whole section — the corridor cycles through photos from many
   * different sources, and one shared line could only credit one of them.
   */
  credit?: string;
};

export type ImageStreamHeroProps = {
  /**
   * Images cycled onto the rails. Both rails run the same sequence, so the
   * corridor reads as one mirrored stream. Fewer than `cards` simply repeat.
   */
  images: StreamImage[];
  /**
   * Cards on each rail at once. More cards means a denser corridor, not a
   * faster one — spacing is derived from this and `speed`. Drop it far below
   * the default and consecutive cards grow too fast to stay overlapped near
   * the exit, which tears a gap in the ribbon.
   * @default 9
   */
  cards?: number;
  /**
   * Seconds for one card to travel the whole corridor.
   * @default 18
   */
  speed?: number;
  /**
   * Vertical placement of the corridor's axis, as a percentage of height.
   * @default 55
   */
  axis?: number;
  /** Override any part of the corridor geometry. Merged over the defaults. */
  path?: CorridorPath;
  /**
   * ── LOCAL ADDITION (not upstream) ───────────────────────────────
   * Opt into interactive rails. Omit it and the render path below is
   * identical to upstream: the corridor stays `aria-hidden` and
   * `pointer-events-none`, purely decorative.
   *
   * Passing it turns each card into a real `<button>` carrying its
   * image's `label`, so the rails are clickable *and* reachable by
   * keyboard. Receives the index into `images`.
   *
   * Kept additive so a future upstream bump stays a clean merge —
   * the three touch points are marked `LOCAL ADDITION`.
   * ───────────────────────────────────────────────────────────────
   */
  onImageSelect?: (index: number) => void;
  /** Content rendered above the corridor. */
  children?: React.ReactNode;
  className?: string;
};
