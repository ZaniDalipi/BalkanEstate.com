import * as React from "react";
import { cn } from "@/src/shared/utils/cn";
import type { CorridorPath } from "../../../../domain/imageCorridor";
import type { StreamImage } from "./imageStreamTypes";
import { CardCaption } from "./CardCaption";

interface CardButtonProps {
  slot: number;
  index: number;
  img: StreamImage | undefined;
  rail: number;
  isActive: boolean;
  p: Required<CorridorPath>;
  face: string;
  cap: string;
  onImageSelect: (index: number) => void;
  setActive: React.Dispatch<React.SetStateAction<number | null>>;
  children: React.ReactNode;
}

/** LOCAL ADDITION: an interactive card's face — a real button named after its place, with the vignette and caption. */
export function CardButton({ slot, index, img, rail, isActive, p, face, cap, onImageSelect, setActive, children }: CardButtonProps) {
  return (
    <button
      type="button"
      onClick={() => onImageSelect(index)}
      // Keyboard focus drives the same `active` state pointer
      // hover does, so tabbing to a card freezes the whole
      // corridor exactly like hovering one does — one path
      // for both input modes, not a separate CSS trigger that
      // could pause a single card and desync it again.
      onFocus={() => setActive(slot)}
      onBlur={() => setActive((cur) => (cur === slot ? null : cur))}
      aria-label={img?.label ?? img?.alt ?? undefined}
      // Both rails are reachable. They used to walk the same
      // sequence, so the left rail was excluded as a pure
      // duplicate that would have doubled every tab stop;
      // now that each slot carries its own place, skipping
      // the left rail would hide half of them from anyone
      // navigating by keyboard.
      tabIndex={0}
      data-active={isActive ? "true" : undefined}
      className={cn(
        face,
        "relative block h-full w-full cursor-pointer overflow-hidden p-0",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/90",
      )}
      style={{
        borderRadius: `${p.cardRadius}cqw`,
        ...(isActive
          ? { boxShadow: "0 24px 60px rgba(0,0,0,.5)" }
          : null),
      }}
    >
      {children}
      {/* Vignette: darkens the corners so a bright photo does
          not bleed into the card beside it. */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 block"
        style={{
          background:
            "radial-gradient(120% 90% at 50% 40%, transparent 55%, rgba(0,0,0,.35) 100%)",
        }}
      />
      {img?.caption ? <CardCaption img={img} rail={rail} cap={cap} /> : null}
    </button>
  );
}
