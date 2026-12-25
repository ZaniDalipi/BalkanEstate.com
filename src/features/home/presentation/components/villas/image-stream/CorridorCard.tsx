import * as React from "react";
import { cn } from "@/src/shared/utils/cn";
import { slotPicture, type CorridorPath } from "../../../../domain/imageCorridor";
import type { StreamImage } from "./imageStreamTypes";
import { CardButton } from "./CardButton";

/** What every card of both rails shares. */
export interface CorridorShared {
  images: StreamImage[];
  slotImage: number[];
  cards: number;
  speed: number;
  axis: number;
  p: Required<CorridorPath>;
  classes: { card: string; face: string; cap: string };
  onImageSelect?: (index: number) => void;
  active: number | null;
  setActive: React.Dispatch<React.SetStateAction<number | null>>;
  offscreen: boolean;
  lift: string | null;
  cardEls: React.MutableRefObject<(HTMLDivElement | null)[]>;
  advanceSlot: (slot: number) => void;
}

/** One card on a rail: its slot's current picture, its place on the path, the freeze and the lift. */
export function CorridorCard({ name, rail, i, shared }: { name: string; rail: number; i: number; shared: CorridorShared }) {
  const { images, slotImage, cards, speed, axis, p, onImageSelect, active, setActive, offscreen, lift, cardEls, advanceSlot } = shared;
  const { card, face, cap } = shared.classes;
  // Flat slot index across both rails, matching cardEls order.
  const slot = rail * cards + i;
  // Which picture this slot is showing right now — see the
  // slotImage note above for why it is not just `i % length`.
  const index = slotPicture(slotImage, slot, images.length);
  const img = images[index];
  // LOCAL ADDITION: interactive rails render an inner <button> face
  // inside the animated card; decorative rails render exactly what
  // upstream does — the image straight into the card.
  const media = img ? (
    <img
      src={img.src}
      alt={img.alt ?? ""}
      loading="lazy"
      decoding="async"
      className="h-full w-full object-cover"
      draggable={false}
    />
  ) : null;

  const isActive = onImageSelect ? active === slot : false;


  return (
    <div
      ref={onImageSelect ? (el) => { cardEls.current[slot] = el; } : undefined}
      // Fires each time the card completes a lap, i.e. exactly at
      // the moment it is reborn at the vanishing point — the one
      // frame where swapping its picture cannot be seen.
      //
      // Guarded on the target because React's animation events
      // bubble: any animated descendant would otherwise advance
      // this slot too. Every slot has to advance at the same rate
      // for the pictures on screen to stay a consecutive run of
      // the list, which is what keeps them distinct.
      onAnimationIteration={(e) => {
        if (e.target === e.currentTarget) advanceSlot(slot);
      }}
      className={cn(card, "absolute", !onImageSelect && "overflow-hidden")}
      style={{
        left: "50%",
        top: `${axis}%`,
        width: `${p.cardWidth}cqw`,
        height: `${p.cardHeight}cqw`,
        marginLeft: `${-p.cardWidth / 2}cqw`,
        marginTop: `${-p.cardHeight / 2}cqw`,
        borderRadius: onImageSelect ? undefined : `${p.cardRadius}cqw`,
        animation: `${name} ${speed}s linear infinite`,
        // Negative delay drops each card mid-flight, so the
        // corridor is already full on the first frame.
        //
        // LOCAL ADDITION: the left rail runs half a step behind
        // the right one. Both rails used the same phase, so card i
        // of one rail and card i of the other were always at
        // exactly the same depth and therefore exactly the same
        // size. At the vanishing point, where `railBirth` crosses
        // each newborn to the opposite side of the axis, that put
        // two identically sized cards on top of each other — the
        // pair overlapped by more than half their width and read
        // as a glitch rather than as depth. It only became visible
        // once the cards were enlarged for phones; with 2.6cqw
        // newborns the collision was too small to notice.
        //
        // Half a step is what makes them interleave: every card in
        // the ribbon now has its own depth, so where two meet, one
        // is plainly nearer and simply passes in front.
        animationDelay: `${-((i + rail * 0.5) * speed) / cards}s`,
        backfaceVisibility: "hidden",
        // LOCAL ADDITION: pause every card — keyed on "is anything
        // active", not "is this card active" — so a hold of any
        // length can't desync one card's phase from its siblings.
        // Has to be inline, not a `[data-ish-paused] .card{...}`
        // stylesheet rule: the `animation` shorthand two lines up
        // is also inline, and it resets animation-play-state to
        // running as part of that same declaration — inline
        // always wins over an external rule for the same
        // property, no matter how the selector is written.
        //
        // Scrolled out of view, every card pauses the same way:
        // 14+ animated 3D layers kept running under the rest of
        // the page, and on Safari that showed up as scroll jank.
        ...((onImageSelect && active !== null) || offscreen ? { animationPlayState: "paused" } : null),
        // Raise the active card above its neighbours. `zIndex` is
        // kept for the flattened case (a browser that ignores
        // preserve-3d), but `translate` is what actually does it
        // here — see the lift effect above.
        ...(isActive ? { zIndex: 20 } : null),
        ...(isActive && lift ? { translate: lift } : null),
      }}
    >
      {onImageSelect ? (
        <CardButton
          slot={slot}
          index={index}
          img={img}
          rail={rail}
          isActive={isActive}
          p={p}
          face={face}
          cap={cap}
          onImageSelect={onImageSelect}
          setActive={setActive}
        >
          {media}
        </CardButton>
      ) : (
        media
      )}
    </div>
  );
}
