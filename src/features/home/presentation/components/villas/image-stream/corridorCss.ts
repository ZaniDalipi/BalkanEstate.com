import { corridorKeyframes, type CorridorPath } from "../../../../domain/imageCorridor";

/** The keyframe and class names of one corridor (unique per instance). */
export interface CorridorNames {
  right: string;
  left: string;
  card: string;
  face: string;
  cap: string;
}

/** The corridor's style sheet: both rails' keyframes, the pauses and, when interactive, the card face's looks. */
export function corridorCss(names: CorridorNames, p: Required<CorridorPath>, interactive: boolean): string {
  const { right, left, card, face, cap } = names;
  return (
    `${corridorKeyframes(1, right, p)}${corridorKeyframes(-1, left, p)}` +
    // Pausing rather than disabling keeps the corridor whole: every card is
    // already dropped mid-flight by its negative delay, so it freezes as a
    // finished still instead of collapsing onto the axis. `!important`
    // because each card's `animation` shorthand is inline, and it resets
    // the play state to running; without it these two rules never applied.
    `@media(prefers-reduced-motion:reduce){.${card}{animation-play-state:paused!important}}` +
    // The corridor is 14 continuously 3D-transformed cards, run at all
    // times it's on screen — the heaviest sustained GPU load on the home
    // page. `html.save-power` (src/shared/utils/perfMode.ts) marks touch/phone
    // devices, where that cost shows up as device heat and battery drain;
    // freeze the same way reduced-motion does rather than unmount the
    // corridor, so the layout and the interactive tap targets stay intact.
    `html.save-power .${card}{animation-play-state:paused!important}` +
    // LOCAL ADDITION: interactive rails.
    //
    // The active card is chosen in JS, not by :hover. Chromium cannot
    // reliably hit-test elements inside this perspective/preserve-3d stack:
    // measured on the real corridor, only 2 of 18 cards were reachable by
    // the pointer anywhere on screen. So the cards opt out of hit testing
    // entirely and the container picks the card under the cursor from their
    // projected rects — which getBoundingClientRect reports correctly.
    //
    // Freezing matters as much as the lift: the cards cross the corridor in
    // seconds, so without a pause clicking one is luck. But the freeze
    // (applied inline below, on every card at once — see the comment
    // there for why it has to be inline) has to apply to every card at
    // once, not just the one under the cursor: each card's CSS animation
    // keeps its own clock, and `animationDelay` spaces them evenly by
    // giving every card a different phase within that clock. Pausing a
    // single card lets its siblings keep running, so however long the
    // hold lasted gets added permanently to that one card's phase — it
    // comes back out of its slot and stays there, rather than resyncing
    // after a lap.
    (interactive
      ? `.${card}{pointer-events:none;` +
        // The lift toward the viewer is a `translate`, which is a property
        // of its own and so can be eased without disturbing the `transform`
        // the corridor animation drives.
        `transition:translate .3s cubic-bezier(.22,1,.36,1)}` +
        // Resting depth: a cast shadow plus a hairline inner edge. Without
        // the edge, neighbouring cards in the ribbon merge into one another
        // where their photos happen to have similar tones.
        `.${face}{transition:transform .3s cubic-bezier(.22,1,.36,1),box-shadow .3s ease,filter .3s ease;` +
        `box-shadow:0 10px 30px rgba(0,0,0,.34),inset 0 0 0 1px rgba(255,255,255,.14)}` +
        // Active/focus: deepen the cast shadow and switch the hairline to
        // gold so the target of a click is unmistakable. The growth itself
        // is no longer a `scale` here — the card is lifted toward the
        // viewer in 3D instead (see the lift effect), which both magnifies
        // it and puts it in front of its neighbours. Scaling as well would
        // compound the two.
        `.${card}:focus-within .${face},.${face}[data-active="true"]{` +
        `box-shadow:0 26px 70px rgba(0,0,0,.55),inset 0 0 0 1.5px rgba(232,184,32,.9);` +
        `filter:saturate(1.08) brightness(1.04)}` +
        // The rule under the name grows on activation — a small, cheap tell
        // that the card is live rather than decoration.
        `.${cap} i{display:block;height:2px;width:14px;margin-bottom:.5cqw;border-radius:2px;` +
        `background:linear-gradient(90deg,#FFEFB0,#E8B820);transition:width .3s ease}` +
        `.${card}:focus-within .${cap} i,.${face}[data-active="true"] .${cap} i{width:34px}`
      : "")
  );
}
