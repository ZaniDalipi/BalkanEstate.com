import * as React from "react";
import { cardLift, type CorridorPath } from "../../../../domain/imageCorridor";

interface CardLiftInput {
  active: number | null;
  onImageSelect?: (index: number) => void;
  cardEls: React.MutableRefObject<(HTMLDivElement | null)[]>;
  perspectiveEl: React.MutableRefObject<HTMLDivElement | null>;
  p: Required<CorridorPath>;
  cards: number;
}

/** LOCAL ADDITION: the `translate` that raises the active card in front of its neighbours (null when none). */
export function useCardLift({ active, onImageSelect, cardEls, perspectiveEl, p, cards }: CardLiftInput): string | null {
  const [lift, setLift] = React.useState<string | null>(null);

  /*
   * LOCAL ADDITION: raise the active card in front of its neighbours.
   *
   * A plain `z-index` cannot do this. The rails live inside a
   * `transform-style: preserve-3d` parent, and within a 3D rendering
   * context siblings are painted in depth order by their real z position —
   * z-index is ignored between them. The hovered card was being drawn
   * behind the larger card in front of it no matter what z-index it got.
   *
   * So it has to actually move toward the viewer. It can't be done by
   * overriding `transform`, because `transform` is what the corridor
   * animation drives and an animation beats an inline style in the
   * cascade. The `translate` property is a separate longhand that composes
   * with `transform` (translate, then rotate, then scale, then transform),
   * so writing `translate: 0 0 Npx` shifts the card forward along z on top
   * of whatever the animation is doing, without touching it.
   *
   * N is derived rather than fixed: under a perspective projection an
   * element at depth d = P - z is magnified by P/d, so lifting it by
   * `d * (1 - 1/k)` magnifies it by exactly k wherever it currently sits.
   * A fixed N would be nearly invisible on a distant card and would blow a
   * near one up several-fold as its depth approached the eye.
   *
   * k is expressed in depth-steps. Consecutive cards differ in apparent
   * size by a constant ratio (the path is geometric), so lifting by more
   * than one step is what guarantees the card clears the neighbour that
   * was covering it.
   *
   * The x/y terms matter as much as the z one. Perspective scales an
   * element's *position* by the same factor it scales its size, which is
   * the whole trick the corridor runs on — so lifting a card straight
   * along z also sweeps it outward, away from the vanishing point and away
   * from the pointer that is hovering it. Pulling its world offset in by
   * 1/k exactly cancels that: the card grows in place, anchored under the
   * cursor, instead of bolting for the edge of the screen.
   */
  React.useEffect(() => {
    if (!onImageSelect || active === null) {
      setLift(null);
      return;
    }
    const el = cardEls.current[active];
    const persp = perspectiveEl.current;
    if (!el || !persp) {
      setLift(null);
      return;
    }
    const P = parseFloat(getComputedStyle(persp).perspective);
    if (!Number.isFinite(P) || P <= 0) {
      setLift(null);
      return;
    }
    let m: DOMMatrixReadOnly;
    try {
      m = new DOMMatrixReadOnly(getComputedStyle(el).transform);
    } catch {
      setLift(null);
      return;
    }
    const depth = P - m.m43; // distance from the eye; only positive is on-screen
    if (!(depth > 0)) {
      setLift(null);
      return;
    }
    setLift(cardLift(m.m41, m.m42, depth, p.exitHeight / p.birthHeight, cards));
  }, [active, onImageSelect, p.exitHeight, p.birthHeight, cards, cardEls, perspectiveEl]);

  return lift;
}
