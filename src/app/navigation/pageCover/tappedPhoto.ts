/**
 * The photo on the card the user has just tapped. The listing that opens shows
 * it at once, under its own larger copy, so the page slides in with its photo
 * already there instead of a blur.
 */

/** A click older than this did not cause the navigation. */
const TAP_MS = 700;
/** After this long the listing's own photo is no longer the one just tapped. */
const FRESH_MS = 5000;
/** Smaller pictures are avatars and icons, not a listing's photo. */
const MIN_SIDE = 72;
const MAX_CLIMB = 12;

let lastTap: { target: Element; at: number } | null = null;
let noted: { src: string; at: number } | null = null;
let listening = false;

/** Remember where the user taps. Idempotent. */
export function watchTaps(): void {
  if (listening || typeof document === 'undefined') return;
  listening = true;
  document.addEventListener('click', (event) => {
    if (event.target instanceof Element) lastTap = { target: event.target, at: performance.now() };
  }, { capture: true, passive: true });
}

function isListingPhoto(img: HTMLImageElement): boolean {
  if (!img.complete || img.naturalWidth <= 40) return false;
  // Blurred placeholders, and slides of a card's carousel that are not showing.
  if (img.closest('[aria-hidden="true"], .opacity-0')) return false;
  const { width, height } = img.getBoundingClientRect();
  return width >= MIN_SIDE && height >= MIN_SIDE;
}

/** The photo of the card around `target`: the nearest ancestor that shows one. */
export function findCardPhoto(target: Element): HTMLImageElement | null {
  let node: Element | null = target;
  for (let i = 0; node && i < MAX_CLIMB; i += 1, node = node.parentElement) {
    // Past the card there are other listings' photos: stop rather than guess.
    if (node.matches('main, body, [data-scroll-container]')) return null;
    const photos = node instanceof HTMLImageElement ? [node] : Array.from(node.querySelectorAll('img'));
    const found = photos.filter(isListingPhoto);
    if (found.length > 1 && !node.matches('article, [role="article"], [data-pressable], button, a')) return null;
    if (found.length > 0) return found[0];
  }
  return null;
}

/** Called as a listing is opened: note the tapped card's photo, if there is one. */
export function noteTappedPhoto(): void {
  noted = null;
  const now = performance.now();
  if (!lastTap || now - lastTap.at > TAP_MS || !lastTap.target.isConnected) return;
  const img = findCardPhoto(lastTap.target);
  if (img) noted = { src: img.currentSrc || img.src, at: now };
}

export function forgetTappedPhoto(): void {
  noted = null;
}

/** What two sizes of one photo have in common: the original's address, or the folder its sizes are in. */
export function photoIdentity(src: string): string {
  try {
    const url = new URL(src, window.location.href);
    const original = url.searchParams.get('url');
    if (original) return original;
    const path = url.pathname.replace(/\/(w\d+|lqip|original)\.\w+$/, '');
    return url.origin + path;
  } catch {
    return src;
  }
}

/** The tapped photo, when it is a smaller size of `src`; null otherwise. */
export function tappedCopyOf(src: string): string | null {
  if (!noted || performance.now() - noted.at > FRESH_MS) return null;
  return photoIdentity(noted.src) === photoIdentity(src) ? noted.src : null;
}
