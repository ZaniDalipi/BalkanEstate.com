import { useLayoutEffect, useRef, type RefObject } from 'react';
import { useLocation } from 'react-router-dom';
import { isInPageState } from '@/src/app/router/navigation';
import { consumeNavigationDirection, consumeBrowserAnimated } from '../navHistory';
import { BARS_MS, choosePageMotion, SLIDE_MS } from './pageMotion';
import { endPhotoFlight, flyPhoto } from './photoFlight';
import { takeTappedPhoto } from './tappedPhoto';

/** Play the entrance again on a page that stays mounted (a profile opening inside its list). */
function restartAnimation(node: HTMLElement): void {
  node.style.animation = 'none';
  void node.offsetWidth;
  node.style.animation = '';
}

/**
 * Gives the page that arrives its entrance. It runs in the commit that swaps
 * the pages, before the browser paints, so the motion adds no wait to the tap.
 * Everything is written straight to the node: no extra React render.
 *
 * `motionKey` names what is on screen; an unchanged key (a filter, a tab, a
 * language switch) plays nothing.
 */
export function usePageMotion(nodeRef: RefObject<HTMLElement | null>, motionKey: string): void {
  const { key, state } = useLocation();
  const shown = useRef({ key, motionKey, node: null as HTMLElement | null });
  const timer = useRef(0);

  useLayoutEffect(() => {
    const previous = shown.current;
    const node = nodeRef.current;
    shown.current = { key, motionKey, node };
    if (previous.key === key) return;

    // Taken for every navigation, so none is left over for the next one.
    const direction = consumeNavigationDirection();
    const animatedByBrowser = consumeBrowserAnimated();
    const photo = takeTappedPhoto();
    if (previous.motionKey === motionKey || isInPageState(state) || !node) return;

    endPhotoFlight();
    const motion = choosePageMotion({ direction, animatedByBrowser, photoInFlight: photo !== null });
    node.dataset.motion = motion;
    if (previous.node === node) restartAnimation(node);
    if (motion === 'photo' && photo) flyPhoto(photo, node);

    // A moving page would drag its fixed bars out of place: they wait, then fade in.
    window.clearTimeout(timer.current);
    if (motion !== 'forward' && motion !== 'back' && motion !== 'up') {
      delete node.dataset.bars;
      return;
    }
    node.dataset.bars = 'waiting';
    timer.current = window.setTimeout(() => {
      node.dataset.bars = 'arriving';
      timer.current = window.setTimeout(() => { delete node.dataset.bars; }, BARS_MS);
    }, SLIDE_MS);
  }, [key, motionKey, state, nodeRef]);

  useLayoutEffect(() => () => {
    window.clearTimeout(timer.current);
    endPhotoFlight();
  }, []);
}
