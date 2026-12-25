"use client";

import * as React from "react";
import { cn } from "@/src/shared/utils/cn";
import { usePauseWhenOffscreen } from "@/src/shared/hooks/usePauseWhenOffscreen";
import { CORRIDOR_PATH, slotPicture } from "../../../domain/imageCorridor";
import type { ImageStreamHeroProps } from "./image-stream/imageStreamTypes";
import { useCorridorSlots } from "./image-stream/useCorridorSlots";
import { useCorridorPointer } from "./image-stream/useCorridorPointer";
import { useCardLift } from "./image-stream/useCardLift";
import { corridorCss } from "./image-stream/corridorCss";
import { CorridorCard, type CorridorShared } from "./image-stream/CorridorCard";

export type { CorridorPath } from "../../../domain/imageCorridor";
export type { StreamImage, ImageStreamHeroProps } from "./image-stream/imageStreamTypes";

/**
 * Two rails of photos rushing toward the viewer (the geometry is explained in
 * domain/imageCorridor). Decorative by default; `onImageSelect` makes every
 * card a button.
 */
export function ImageStreamHero({
  images,
  cards = 9,
  speed = 18,
  axis = 55,
  path,
  onImageSelect,
  children,
  className,
  ...props
}: React.ComponentProps<"div"> & ImageStreamHeroProps) {
  const id = React.useId().replace(/[^a-zA-Z0-9]/g, "");
  const right = `ish-r-${id}`;
  const left = `ish-l-${id}`;
  const card = `ish-c-${id}`;
  // LOCAL ADDITION: inner face (carries the hover lift) and its caption.
  const face = `ish-f-${id}`;
  const cap = `ish-p-${id}`;

  const p = React.useMemo(() => ({ ...CORRIDOR_PATH, ...path }), [path]);

  // Freeze the corridor while it is scrolled out of view (see the pause in
  // the card style below).
  const { ref: rootEl, offscreen } = usePauseWhenOffscreen<HTMLDivElement>();

  const perspectiveEl = React.useRef<HTMLDivElement | null>(null);
  const { slotImage, advanceSlot } = useCorridorSlots(cards, images.length);
  const {
    active, setActive, cardEls, pendingPick,
    handlePointerDown, handlePointerMove, releasePointer, cancelPointer,
  } = useCorridorPointer(onImageSelect);
  const lift = useCardLift({ active, onImageSelect, cardEls, perspectiveEl, p, cards });

  const css = React.useMemo(
    () => corridorCss({ right, left, card, face, cap }, p, Boolean(onImageSelect)),
    [right, left, card, face, cap, onImageSelect, p],
  );

  const shared: CorridorShared = {
    images, slotImage, cards, speed, axis, p, classes: { card, face, cap },
    onImageSelect, active, setActive, offscreen, lift, cardEls, advanceSlot,
  };

  return (
    <div
      ref={rootEl}
      className={cn("relative overflow-hidden", className)}
      {...props}
      style={{ containerType: "inline-size", ...props.style }}
    >
      <style>{css}</style>

      {/* LOCAL ADDITION: the container owns the pointer; the cards opt out. */}
      <div
        aria-hidden={onImageSelect ? undefined : true}
        ref={perspectiveEl}
        className={cn("absolute inset-0", !onImageSelect && "pointer-events-none")}
        style={{
          perspective: `${p.perspective}cqw`,
          perspectiveOrigin: `50% ${axis}%`,
          cursor: onImageSelect && active !== null ? "pointer" : undefined,
        }}
        onPointerDown={onImageSelect ? handlePointerDown : undefined}
        onPointerMove={onImageSelect ? handlePointerMove : undefined}
        onPointerUp={onImageSelect ? releasePointer : undefined}
        onPointerCancel={onImageSelect ? cancelPointer : undefined}
        // Clears the state but deliberately not `pendingPick`: on touch this
        // fires before the click that is about to use it.
        onPointerLeave={onImageSelect ? () => { releasePointer(); setActive(null); } : undefined}
        onClick={
          onImageSelect
            ? () => {
                // The ref first: on touch, `pointerleave` has already fired by
                // now and may have cleared the state. See the note on
                // `pendingPick`.
                const slot = pendingPick.current ?? active;
                pendingPick.current = null;
                if (slot === null) return;
                // The active card's *current* picture, not a fixed function of
                // its slot — slots rotate through the list as they wrap.
                onImageSelect(slotPicture(slotImage, slot, images.length));
              }
            : undefined
        }
      >
        <div
          className="absolute inset-0"
          style={{ transformStyle: "preserve-3d" }}
        >
          {[right, left].map((name, rail) =>
            Array.from({ length: cards }, (_, i) => (
              <CorridorCard key={`${name}-${i}`} name={name} rail={rail} i={i} shared={shared} />
            )),
          )}
        </div>
      </div>

      {children}
    </div>
  );
}

export default ImageStreamHero;
