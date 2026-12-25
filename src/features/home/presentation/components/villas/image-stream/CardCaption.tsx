import * as React from "react";
import { cn } from "@/src/shared/utils/cn";
import type { StreamImage } from "./imageStreamTypes";

/** The place, country and credit at the foot of a card, on the side that leaves the screen last. */
export function CardCaption({ img, rail, cap }: { img: StreamImage; rail: number; cap: string }) {
  return (
    <>
      {/* Scrim keeps the name legible over any photo. */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 block"
        style={{
          height: "52%",
          background:
            "linear-gradient(to top, rgba(0,0,0,.85), rgba(0,0,0,.3) 55%, transparent)",
        }}
      />
      {/* Sized in cqw so it tracks the corridor: distant
          cards read as texture, near ones as a label. */}
      <span
        // LOCAL ADDITION: the caption sits on whichever
        // side of the card leaves the screen last.
        //
        // Each rail exits toward its own edge, so the
        // outer half of a card is the first thing to go.
        // With the caption always on the left, the ones on
        // the left rail had their names sliced off exactly
        // as they grew large enough to read — "Crete" and
        // "Halkidiki" were clipped mid-word. Mirroring the
        // *position* keeps the whole name on screen for
        // the entire pass. Only the position mirrors: the
        // text itself is untouched and still reads
        // left-to-right.
        className={cn(
          cap,
          "pointer-events-none absolute inset-x-0 bottom-0 block text-white",
          rail === 1 ? "text-right" : "text-left",
        )}
        style={{
          padding: "0 1.2cqw 1.1cqw",
          textShadow: "0 1px 3px rgba(0,0,0,.65)",
        }}
      >
        {/* The rule is a block of fixed width, so it needs
            shunting over by hand — `text-align` cannot
            move it. */}
        <i aria-hidden style={rail === 1 ? { marginLeft: "auto" } : undefined} />
        <span
          className="block"
          style={{ fontSize: "1.5cqw", fontWeight: 600, letterSpacing: "-0.01em", lineHeight: 1.15 }}
        >
          {img.caption}
        </span>
        {img.sublabel ? (
          <span
            className="block"
            style={{
              fontSize: "0.95cqw",
              fontWeight: 600,
              letterSpacing: "0.14em",
              textTransform: "uppercase",
              color: "rgba(255,239,176,.85)",
              marginTop: ".25cqw",
            }}
          >
            {img.sublabel}
          </span>
        ) : null}
        {/* Quieter than the country line and smaller than
            anything else on the card: it has to be legible
            without competing with the place name. */}
        {img.credit ? (
          <span
            className="block"
            style={{
              fontSize: "0.72cqw",
              fontWeight: 500,
              color: "rgba(255,255,255,.62)",
              marginTop: ".3cqw",
            }}
          >
            {img.credit}
          </span>
        ) : null}
      </span>
    </>
  );
}
