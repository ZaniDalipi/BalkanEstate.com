import * as React from "react";
import { nextSlotPicture, seedSlots } from "../../../../domain/imageCorridor";

/** Which picture each card slot shows; a slot moves on to an unused picture each time it laps. */
export function useCorridorSlots(cards: number, imageCount: number) {
  /*
   * LOCAL ADDITION: which picture each card slot is currently showing.
   *
   * Upstream derives it as `slotIndex % images.length`, which has two
   * consequences that only become visible once you pass it more pictures
   * than there are cards. A slot is pinned to one picture for the lifetime
   * of the component, so with 8 cards a rail only ever shows the first 8 of
   * however many were handed in — the rest are simply never displayed. And
   * because both rails walk that same expression, the left rail mirrors the
   * right exactly, so every place on screen appears twice.
   *
   * Instead slot `s` starts on picture `s` and jumps forward by the number of
   * slots each time it wraps to the back of the corridor, so it walks the
   * whole list over successive laps and no two slots ever land on the same
   * picture.
   *
   * That last part is the reason for the stride. Every card shares one
   * period, so at any instant a slot has completed either k or k-1 laps —
   * never further apart than that. Slots s and s' therefore show
   * `s + k·slots` and `s' + (k or k-1)·slots`; those are equal only if
   * `s' - s` is 0 or `slots` (mod total), and with both indices below
   * `slots` neither can happen. An earlier attempt handed indices out from
   * a single shared cursor instead, which is not collision-free: the cursor
   * laps the list while the slowest slots are still on their first picture,
   * and re-issues an index that is visibly still on screen.
   *
   * The swap lands on the frame where the card is a few pixels wide at the
   * vanishing point, so it is not perceptible.
   */
  const slotCount = cards * 2;
  const [slotImage, setSlotImage] = React.useState<number[]>(() =>
    seedSlots(slotCount),
  );

  // Re-seed when the geometry or the list changes, so the invariant above
  // ("every slot on a different picture") holds for the new inputs too.
  React.useEffect(() => {
    setSlotImage(seedSlots(slotCount));
  }, [slotCount, imageCount]);

  const advanceSlot = React.useCallback(
    (slot: number) => {
      const total = imageCount;
      // Nothing to rotate through: every slot is already showing a picture
      // and there is no unused one to move on to.
      if (total <= slotCount) return;
      setSlotImage((prev) => {
        const next = prev.slice();
        next[slot] = nextSlotPicture(prev[slot] ?? slot, slotCount, total);
        return next;
      });
    },
    [imageCount, slotCount],
  );

  return { slotImage, advanceSlot };
}
