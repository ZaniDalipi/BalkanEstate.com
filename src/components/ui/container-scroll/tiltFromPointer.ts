/** How far the tablet leans, at most, toward the pointer (degrees). */
export const MAX_TILT = { sideways: 10, upDown: 6 } as const;

/**
 * The tablet's lean for a pointer at (x, y) in a viewport of width × height:
 * measured from the viewport's centre, so it needs no layout read per move.
 */
export const tiltFromPointer = (x: number, y: number, width: number, height: number): { rotateX: number; rotateY: number } => {
  const clamp = (v: number) => Math.max(-1, Math.min(1, v));
  const nx = width > 0 ? clamp((x / width) * 2 - 1) : 0;
  const ny = height > 0 ? clamp((y / height) * 2 - 1) : 0;
  return { rotateY: nx * MAX_TILT.sideways, rotateX: -ny * MAX_TILT.upDown };
};
