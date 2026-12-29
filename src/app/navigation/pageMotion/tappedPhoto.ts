import { isOnScreen, type Box } from './flightGeometry';
import { MOVING_PAGES_QUERY } from './pageMotion';

/**
 * The photo on the card the user has just tapped, noted while that card is
 * still on screen so the listing that opens can receive it (`photoFlight.ts`).
 */
export interface TappedPhoto {
  src: string;
  crossOrigin: string | null;
  box: Box;
  radius: number;
  at: number;
}

/** A click older than this did not cause the navigation. */
const TAP_MS = 700;
/** After this long the user has stopped connecting the tap with the page. */
const FRESH_MS = 2500;
/** Smaller pictures are avatars and icons, not a listing's photo. */
const MIN_SIDE = 72;
const MAX_CLIMB = 12;

let lastTap: { target: Element; at: number } | null = null;
let noted: TappedPhoto | null = null;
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
  const box = img.getBoundingClientRect();
  return box.width >= MIN_SIDE && box.height >= MIN_SIDE
    && isOnScreen(box, { width: window.innerWidth, height: window.innerHeight });
}

/** The photo of the card around `target`: the nearest ancestor that shows one. */
export function findCardPhoto(target: Element): HTMLImageElement | null {
  let node: Element | null = target;
  for (let i = 0; node && i < MAX_CLIMB; i += 1, node = node.parentElement) {
    // Past the card there are other listings' photos: stop rather than guess.
    if (node.matches('main, body, [data-scroll-container]')) return null;
    const photo = node instanceof HTMLImageElement ? [node] : Array.from(node.querySelectorAll('img'));
    const found = photo.filter(isListingPhoto);
    if (found.length > 1 && !node.matches('article, [role="article"], [data-pressable], button, a')) return null;
    if (found.length > 0) return found[0];
  }
  return null;
}

function mayFly(): boolean {
  return !!window.matchMedia?.(MOVING_PAGES_QUERY).matches
    && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    && !document.documentElement.classList.contains('reduce-motion')
    && typeof Element.prototype.animate === 'function';
}

/** Called as a listing is opened: note the tapped card's photo, if there is one. */
export function noteTappedPhoto(): void {
  noted = null;
  const now = performance.now();
  if (!lastTap || now - lastTap.at > TAP_MS || !lastTap.target.isConnected || !mayFly()) return;
  const img = findCardPhoto(lastTap.target);
  if (!img) return;
  const { left, top, width, height } = img.getBoundingClientRect();
  noted = {
    src: img.currentSrc || img.src,
    crossOrigin: img.crossOrigin,
    box: { left, top, width, height },
    radius: 12,
    at: now,
  };
}

/** Take the noted photo; it belongs to one page change only. */
export function takeTappedPhoto(): TappedPhoto | null {
  const photo = noted;
  noted = null;
  return photo && performance.now() - photo.at <= FRESH_MS ? photo : null;
}

export function forgetTappedPhoto(): void {
  noted = null;
}
