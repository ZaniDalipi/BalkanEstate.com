/* ── the corridor ────────────────────────────────────────────────
 * Two rails of cards ride from far behind the screen toward the
 * viewer. Perspective alone does the work that looks like two
 * animations: as a card's z grows it gets bigger *and* its screen x
 * sweeps outward from the vanishing point, because the projection
 * scales position and size by the same factor.
 *
 * Three things shape it, and each one fixes a specific artefact:
 *
 * 1. Depth is authored as *apparent size*, geometrically — each card
 *    is a constant ratio bigger than the one behind it, all the way
 *    out. Spacing a straight z-range evenly instead makes the near
 *    cards tear apart from each other as the projection blows up.
 * 2. The rails open hard in the first stretch and then hold
 *    (`fan` > 1). That opening cancels the — still slow — growth back
 *    there, so the ribbon leaves the centre as a flat band, bends
 *    once, and only then runs out on the diagonal. Parallel rails
 *    project to a straight cone with no bend at all.
 * 3. Neither end of the loop is ever on screen. A card dies with its
 *    inner edge past 50cqw, clear of the container's edge. And it is
 *    born *across* the axis — `railBirth` is negative, so the newest
 *    card starts on the far side and sweeps back through the centre.
 *    That plugs the throat: the axis stays covered at every instant,
 *    and a newborn lands behind cards that already cover it, so it
 *    needs no fade in. Birthing on its own side instead leaves a hole
 *    at dead centre that blinks open once every cycle.
 *
 * Every length is in `cqw` — a percentage of the container's width —
 * so the whole corridor keeps its proportions at any size. The
 * defaults were fitted numerically against a reference recording's
 * card-height and edge-position profile, not eyeballed.
 * ─────────────────────────────────────────────────────────────── */

/**
 * Geometry of the corridor. Every length is `cqw`, a percentage of the
 * container's width, so the shape is resolution-independent.
 *
 * These interact: the ribbon only stays solid while consecutive cards
 * overlap, which needs `exitHeight / birthHeight` spread over enough
 * `cards`. Raising `exitHeight`, dropping `cards`, or pulling `railExit`
 * in all push toward a visible tear near the frame edge.
 */
export type CorridorPath = {
  /** Strength of the projection. Lower is a wider-angle, more dramatic rush. @default 30 */
  perspective?: number;
  /** Card width in world units. @default 18 */
  cardWidth?: number;
  /** Card height in world units. @default 25 */
  cardHeight?: number;
  /** Corner radius applied to each card. @default 0.4 */
  cardRadius?: number;
  /** On-screen card height at the waist, where a card is born. @default 2.6 */
  birthHeight?: number;
  /** On-screen card height as a card leaves the frame. @default 46 */
  exitHeight?: number;
  /**
   * Lateral offset at birth. Negative starts the card across the axis so the
   * centre never opens up — see note 3 above. @default -11
   */
  railBirth?: number;
  /** Lateral offset once the rails have finished opening. @default 44 */
  railExit?: number;
  /** How front-loaded the opening is. >1 opens early then holds. @default 3.3 */
  fan?: number;
  /** Y-rotation at birth, degrees. @default 6 */
  turnBirth?: number;
  /** Y-rotation at exit, degrees. @default 28 */
  turnExit?: number;
  /** Keyframe stops used to trace the curve. Raise only if motion looks faceted. @default 24 */
  stops?: number;
};

/** The corridor's default geometry. */
export const CORRIDOR_PATH: Required<CorridorPath> = {
  perspective: 30,
  cardWidth: 18,
  cardHeight: 25,
  cardRadius: 0.4,
  birthHeight: 2.6,
  exitHeight: 46,
  railBirth: -11,
  railExit: 44,
  fan: 3.3,
  turnBirth: 6,
  turnExit: 28,
  stops: 24,
};

/**
 * LOCAL ADDITION: how far the hovered card is lifted toward the viewer,
 * measured in corridor depth-steps (the constant size ratio between two
 * consecutive cards). Anything above 1 puts it in front of the neighbour
 * that would otherwise cover it; the extra margin clears the one after it
 * too, without the card ballooning.
 */
export const HOVER_STEPS = 1.6;

/**
 * LOCAL ADDITION: how far outside a card a touch still counts as hitting it.
 * Roughly half the difference between a fingertip's contact patch and the
 * single point the browser reports for it.
 */
export const TOUCH_SLOP_PX = 22;

/**
 * LOCAL ADDITION: how far a finger may roll after touching down before the
 * corridor is allowed to reconsider which card is under it.
 *
 * A finger is not a cursor — it lands, spreads, and rolls a few pixels before
 * it lifts. Every one of those micro-moves used to re-run the pick, so on a
 * corridor of overlapping cards the selection could hand off to a neighbour
 * between touching a card and the click firing, and the wrong destination
 * opened. Below this distance the first choice stands; past it the touch is a
 * deliberate drag and re-picking is what the user wants.
 */
export const TOUCH_STICKY_PX = 16;

/** Sample the path once so the CSS keyframes trace the real curve. */
export function corridorKeyframes(dir: 1 | -1, name: string, p: Required<CorridorPath>) {
  const steps: string[] = [];
  for (let s = 0; s <= p.stops; s++) {
    const u = s / p.stops;
    // Geometric in apparent size, so consecutive cards keep a constant size
    // ratio and the ribbon stays solid at both ends.
    const scale =
      (p.birthHeight / p.cardHeight) *
      Math.pow(p.exitHeight / p.birthHeight, u);
    const z = p.perspective * (1 - 1 / scale);
    const rail =
      p.railExit - (p.railExit - p.railBirth) * Math.pow(1 - u, p.fan);
    const turn = p.turnBirth + (p.turnExit - p.turnBirth) * u;
    steps.push(
      `${(u * 100).toFixed(2)}%{transform:translate3d(${(dir * rail).toFixed(
        2,
      )}cqw,0,${z.toFixed(2)}cqw) rotateY(${(-dir * turn).toFixed(2)}deg)}`,
    );
  }
  return `@keyframes ${name}{${steps.join("")}}`;
}

/** Slot `s` starts on picture `s`. */
export const seedSlots = (slotCount: number) => Array.from({ length: slotCount }, (_, s) => s);

/**
 * A slot's next picture after a lap: forward by the number of slots, so no
 * two slots ever land on the same picture (see useCorridorSlots).
 */
export const nextSlotPicture = (current: number, slotCount: number, total: number) =>
  (current + slotCount) % total;

/** The picture a slot is showing right now. */
export const slotPicture = (slotImage: number[], slot: number, total: number) =>
  (slotImage[slot] ?? slot) % Math.max(total, 1);

/**
 * The `translate` that lifts a card HOVER_STEPS depth-steps toward the viewer
 * from `depth`, pulling its world offset (x, y) in so it grows in place under
 * the pointer (see useCardLift). `growth` is exitHeight / birthHeight.
 */
export function cardLift(x: number, y: number, depth: number, growth: number, cards: number): string {
  const step = Math.pow(growth, 1 / Math.max(cards, 1));
  const k = Math.pow(step, HOVER_STEPS);
  const pull = 1 / k - 1; // negative: draws the card back toward the axis
  return (
    `${(x * pull).toFixed(2)}px ${(y * pull).toFixed(2)}px ` +
      `${(depth * (1 - 1 / k)).toFixed(2)}px`
  );
}
