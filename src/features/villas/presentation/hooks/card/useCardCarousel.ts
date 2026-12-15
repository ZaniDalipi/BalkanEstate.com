import { useCallback, useRef, useState } from 'react';
import type React from 'react';
import { swipeDirection } from '../../../domain/villaCard';

/**
 * The card's image carousel: the current image, the order images were visited (the paint
 * order for the cross-fade), arrows and swipe. A recycled card goes back to its first image.
 */
export function useCardCarousel(propertyId: string, imageCount: number) {
  const [imgIndex, setImgIndex] = useState(0);
  const touchRef = useRef<{ x: number; y: number } | null>(null);
  // A swipe ends in a synthetic click on most mobile browsers; without this
  // guard flicking through the gallery navigated to the property page.
  const swipedRef = useRef(false);

  // Every image the user has landed on, oldest first. Doubles as the paint
  // order: the incoming image is always stacked directly on top of the one
  // that was on screen a moment ago, so the fade never reveals a third image
  // (or the backdrop) in between.
  const orderRef = useRef<number[]>([0]);
  if (orderRef.current[orderRef.current.length - 1] !== imgIndex) {
    orderRef.current = [...orderRef.current.filter(i => i !== imgIndex), imgIndex];
  }
  const layerZ = (i: number) => orderRef.current.indexOf(i) + 1; // 0 = never visited
  const visited = (i: number) => orderRef.current.includes(i);

  // Recycled cards (pagination, filter changes) must not keep showing image 4
  // of the listing that used to live in this slot.
  const [renderedId, setRenderedId] = useState(propertyId);
  if (renderedId !== propertyId) {
    setRenderedId(propertyId);
    setImgIndex(0);
    orderRef.current = [0];
  }

  // Every index computation is guarded on a non-empty gallery: with no
  // images `% 0` yields NaN, and an opacity keyed off NaN renders nothing.
  const step = useCallback((dir: 1 | -1) => {
    if (imageCount < 2) return;
    setImgIndex(i => (i + dir + imageCount) % imageCount);
  }, [imageCount]);

  const prevImg = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    step(-1);
  }, [step]);

  const nextImg = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    step(1);
  }, [step]);

  const onTouchStart = useCallback((e: React.TouchEvent) => {
    const t = e.touches[0];
    touchRef.current = { x: t.clientX, y: t.clientY };
    // Cleared here rather than only on click: browsers that suppress
    // the synthetic click after a swipe would otherwise leave the flag set
    // and eat the *next* genuine tap on the card.
    swipedRef.current = false;
  }, []);

  const onTouchEnd = useCallback((e: React.TouchEvent) => {
    const start = touchRef.current;
    touchRef.current = null;
    if (!start || imageCount < 2) return;
    const t = e.changedTouches[0];
    const dir = swipeDirection(start.x - t.clientX, start.y - t.clientY);
    if (dir === 0) return;
    swipedRef.current = true;
    step(dir);
  }, [imageCount, step]);

  const onTouchCancel = useCallback(() => { touchRef.current = null; }, []);

  return {
    imgIndex, setImgIndex, layerZ, visited, prevImg, nextImg, swipedRef,
    touch: { onTouchStart, onTouchEnd, onTouchCancel },
  };
}

export type CardCarousel = ReturnType<typeof useCardCarousel>;
