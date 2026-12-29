import { flightStart, matchPhoto } from './flightGeometry';
import type { TappedPhoto } from './tappedPhoto';

/**
 * The tapped card's photo grows into the gallery of the listing that opens.
 *
 * One `<img>`, already downloaded by the card, on one fixed layer: it moves by
 * `transform`, so it stays smooth while the listing is still mounting. It then
 * waits for the gallery's own, sharper photo and dissolves into it, so the top
 * of the page is never blank. It takes no touches, and a scroll ends it.
 */

const FLIGHT_MS = 380;
const DISSOLVE_MS = 200;
/** The gallery fades its photo in over this long once loaded. */
const GALLERY_FADE_MS = 320;
/** Give up waiting for the gallery to mount, and for its photo to load. */
const FIND_MS = 700;
const LOAD_MS = 1500;
const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';

/** Set on the gallery's frame (`PropertyGallery`). */
const TARGET = '[data-photo-target]';
/** Set on each photo inside it. */
const TARGET_PHOTO = '[aria-hidden="false"] img[data-gallery-url]';

let endCurrent: (() => void) | null = null;

function createLayer(photo: TappedPhoto): { layer: HTMLDivElement; img: HTMLImageElement } {
  const layer = document.createElement('div');
  layer.setAttribute('aria-hidden', 'true');
  layer.dataset.photoFlight = '';
  layer.style.cssText = 'position:fixed;z-index:60;overflow:hidden;pointer-events:none;will-change:transform,opacity;';
  const img = document.createElement('img');
  img.alt = '';
  img.decoding = 'sync';
  if (photo.crossOrigin !== null) img.crossOrigin = photo.crossOrigin;
  img.src = photo.src;
  img.style.cssText = 'display:block;width:100%;height:100%;max-width:none;object-fit:cover;';
  layer.appendChild(img);
  return { layer, img };
}

function place(layer: HTMLElement, box: { left: number; top: number; width: number; height: number }): void {
  layer.style.left = `${box.left}px`;
  layer.style.top = `${box.top}px`;
  layer.style.width = `${box.width}px`;
  layer.style.height = `${box.height}px`;
}

/** Fly `photo` into the gallery inside `page`. Returns nothing: it cleans up after itself. */
export function flyPhoto(photo: TappedPhoto, page: HTMLElement): void {
  endCurrent?.();
  const { layer, img } = createLayer(photo);
  let frame = 0;
  let timer = 0;
  let ended = false;

  const end = () => {
    ended = true;
    cancelAnimationFrame(frame);
    window.clearTimeout(timer);
    window.removeEventListener('scroll', dissolve, true);
    layer.remove();
    if (endCurrent === end) endCurrent = null;
  };
  function dissolve(): void {
    window.removeEventListener('scroll', dissolve, true);
    if (ended) return;
    layer.animate([{ opacity: 1 }, { opacity: 0 }], { duration: DISSOLVE_MS, easing: 'ease-out', fill: 'forwards' });
    window.clearTimeout(timer);
    timer = window.setTimeout(end, DISSOLVE_MS);
  }
  endCurrent = end;

  // Until the gallery is there, the photo stays exactly where the card had it.
  place(layer, photo.box);
  layer.style.borderRadius = `${photo.radius}px`;
  document.body.appendChild(layer);

  const waitForPhoto = (since: number) => {
    const target = page.querySelector<HTMLImageElement>(TARGET_PHOTO);
    const loaded = !!target?.complete && target.naturalWidth > 0;
    if (!target || loaded || performance.now() - since > LOAD_MS) {
      timer = window.setTimeout(dissolve, loaded ? GALLERY_FADE_MS : 0);
      return;
    }
    timer = window.setTimeout(() => waitForPhoto(since), 60);
  };

  const fly = (target: HTMLElement) => {
    const box = target.getBoundingClientRect();
    const start = flightStart(photo.box, box, photo.radius);
    const timing: KeyframeAnimationOptions = { duration: FLIGHT_MS, easing: EASE, fill: 'both' };
    layer.style.borderRadius = '';
    place(layer, box);
    const flight = layer.animate([{ ...start }, { transform: 'none', clipPath: 'inset(0px 0px round 0px)' }], timing);
    const landing = target.querySelector(TARGET_PHOTO)?.getBoundingClientRect();
    if (landing) img.animate([{ transform: 'none' }, { transform: matchPhoto(box, landing) }], timing);
    // Not a timer: on a slow phone the flight starts late, with the first frame.
    flight.onfinish = () => {
      if (ended) return;
      // From here the photo is part of a page that scrolls: never float over it.
      window.addEventListener('scroll', dissolve, { capture: true, passive: true });
      waitForPhoto(performance.now());
    };
  };

  const since = performance.now();
  const find = () => {
    const target = page.isConnected ? page.querySelector<HTMLElement>(TARGET) : null;
    if (target && target.offsetWidth > 0) fly(target);
    else if (!page.isConnected || performance.now() - since > FIND_MS) dissolve();
    else frame = requestAnimationFrame(find);
  };
  find();
}

/** Drop a photo still in the air: the user has moved on to another page. */
export function endPhotoFlight(): void {
  endCurrent?.();
}
