import { useEffect } from 'react';
import { swipeAngle, swipeKind, SWIPE_GAP_MS, twistCamera, wheelMove, type SwipeKind } from './trackpad';

/** Safari's own event for two fingers on a trackpad. */
interface GestureEvent extends UIEvent {
  rotation: number;
  scale: number;
}

const isVector = (map: google.maps.Map) => String(map.getRenderingType()) === 'VECTOR';

/** Swipe sideways: turn. Shift + swipe: turn and tilt. Up/down and pinch stay Google's zoom. */
function listenToSwipes(map: google.maps.Map, div: HTMLElement): () => void {
  let kind: SwipeKind | null = null;
  let far = { dx: 0, dy: 0 };
  let last = -Infinity;

  const onWheel = (e: WheelEvent) => {
    if (e.ctrlKey || !isVector(map)) return; // ctrlKey: a pinch
    if (e.timeStamp - last > SWIPE_GAP_MS) {
      kind = null;
      far = { dx: 0, dy: 0 };
    }
    last = e.timeStamp;
    const move = wheelMove(e);
    far = { dx: far.dx + move.dx, dy: far.dy + move.dy };
    // One swipe keeps one meaning, so a zoom that drifts sideways never turns the map.
    kind ??= swipeKind(far, e.shiftKey);
    if (kind !== 'turn' && kind !== 'angle') return;
    e.preventDefault();
    e.stopPropagation();
    map.moveCamera(swipeAngle({ heading: map.getHeading() ?? 0, tilt: map.getTilt() ?? 0 }, move, kind));
  };

  div.addEventListener('wheel', onWheel, { capture: true, passive: false });
  return () => div.removeEventListener('wheel', onWheel, true);
}

/** Safari on a Mac: a twist turns the map and a pinch zooms it, instead of zooming the whole page. */
function listenToTwists(map: google.maps.Map, div: HTMLElement): () => void {
  let start = { heading: 0, zoom: 0 };
  const onStart = (e: Event) => {
    if (!isVector(map)) return;
    e.preventDefault();
    start = { heading: map.getHeading() ?? 0, zoom: map.getZoom() ?? 0 };
  };
  const onChange = (e: Event) => {
    if (!isVector(map)) return;
    e.preventDefault();
    map.moveCamera(twistCamera(start, e as GestureEvent));
  };
  div.addEventListener('gesturestart', onStart);
  div.addEventListener('gesturechange', onChange);
  return () => {
    div.removeEventListener('gesturestart', onStart);
    div.removeEventListener('gesturechange', onChange);
  };
}

/**
 * Turns and tilts the map with two fingers on a trackpad, which Google's map
 * doesn't do itself. Touch screens are left alone: there Google does, and iPhones
 * and iPads send Safari's twist events as well. Pass null to switch it off.
 */
export function useTrackpadTurn(map: google.maps.Map | null): void {
  useEffect(() => {
    if (!map) return;
    const div = map.getDiv();
    const stopSwipes = listenToSwipes(map, div);
    const stopTwists = navigator.maxTouchPoints > 0 ? undefined : listenToTwists(map, div);
    return () => {
      stopSwipes();
      stopTwists?.();
    };
  }, [map]);
}
