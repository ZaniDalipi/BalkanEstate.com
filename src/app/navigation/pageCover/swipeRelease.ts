/**
 * After a swipe back the dragged page stays where the finger left it until the
 * loading screen is up, so it never jumps back into place in between.
 */

/** The step back led nowhere (or is very slow): let the page go. */
const GIVE_UP_MS = 1500;

let held: { release: () => void; timer: number } | null = null;

export function holdSwipe(release: () => void): void {
  releaseSwipe();
  held = { release, timer: window.setTimeout(releaseSwipe, GIVE_UP_MS) };
}

/** Put the dragged page back at rest. Does nothing when there is none. */
export function releaseSwipe(): void {
  if (!held) return;
  const { release, timer } = held;
  held = null;
  window.clearTimeout(timer);
  release();
}
