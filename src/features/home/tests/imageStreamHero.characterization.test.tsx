/**
 * Characterization of the villa corridor before its split (taps, scroll
 * cancel and the off-screen pause are covered in src/tests/imageStreamHero*):
 * the decorative and the interactive markup with the generated keyframes,
 * the slot rotation as cards lap, the hover pick and freeze, the keyboard
 * lift toward the viewer and the touch slop.
 */
import React from 'react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render } from '@testing-library/react';
import { ImageStreamHero } from '@/src/features/home/presentation/components/villas/ImageStreamHero';

const img = (i: number) => ({
  src: `https://cdn.example.com/p${i}.webp`,
  alt: i % 2 ? `Alt ${i}` : undefined,
  label: i % 3 ? `Place ${i}` : undefined,
  caption: i % 4 === 3 ? undefined : `Place ${i}`,
  sublabel: i % 2 ? 'GREECE' : undefined,
  credit: i % 5 === 0 ? `Photo ${i}` : undefined,
});
const images = Array.from({ length: 9 }, (_, i) => img(i));

const layerOf = (c: HTMLElement) => c.querySelector('[style*="perspective"]') as HTMLElement;
const cardsOf = (c: HTMLElement) => Array.from(layerOf(c).firstElementChild!.children) as HTMLElement[];

/** Cards marked with data-rect get that box; every other element stays zero-sized. */
beforeAll(() => {
  const real = Element.prototype.getBoundingClientRect;
  Element.prototype.getBoundingClientRect = function (this: Element) {
    const box = this instanceof HTMLElement ? this.dataset.rect : undefined;
    if (box) {
      const [left, top, right, bottom] = box.split(',').map(Number);
      return { x: left, y: top, left, top, right, bottom, width: right - left, height: bottom - top, toJSON() {} } as DOMRect;
    }
    return real.call(this);
  };
});

/**
 * React listens for whichever animation-iteration name the browser supports;
 * jsdom has no AnimationEvent, so both names are sent and React hears one.
 */
const lap = (el: Element) => {
  fireEvent(el, new Event('animationiteration', { bubbles: true }));
  fireEvent(el, new Event('webkitAnimationIteration', { bubbles: true }));
};

let frames: FrameRequestCallback[] = [];
const flushFrames = () => act(() => { const f = frames; frames = []; f.forEach((cb) => cb(0)); });
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); frames = []; });

describe('ImageStreamHero (characterization)', () => {
  it('decorative corridor: markup, keyframes and pause rules', () => {
    const { container } = render(<ImageStreamHero images={images} cards={3} speed={24} axis={50} className="h-96" data-x="1">
      <p>Over the corridor</p>
    </ImageStreamHero>);
    expect(container.innerHTML).toMatchSnapshot();
  });

  it('interactive corridor with a custom path', () => {
    const { container } = render(
      <ImageStreamHero images={images} cards={3} path={{ perspective: 40, stops: 4, cardRadius: 1 }} onImageSelect={() => {}} />,
    );
    expect(container.innerHTML).toMatchSnapshot();
  });

  it('moves a slot to the next unused picture each lap, only while pictures are left over', () => {
    const onImageSelect = vi.fn();
    const { container } = render(<ImageStreamHero images={images} cards={2} onImageSelect={onImageSelect} />);
    const srcOf = (k: number) => cardsOf(container)[k].querySelector('img')!.getAttribute('src');
    expect(srcOf(1)).toBe(images[1].src);
    lap(cardsOf(container)[1]);
    expect(srcOf(1)).toBe(images[5].src);
    lap(cardsOf(container)[1]);
    expect(srcOf(1)).toBe(images[0].src);
    // A bubbling iteration from a child does not move the slot.
    lap(cardsOf(container)[1].querySelector('img')!);
    expect(srcOf(1)).toBe(images[0].src);
    fireEvent.click(cardsOf(container)[1].querySelector('button')!);
    expect(onImageSelect).toHaveBeenLastCalledWith(0);

    const few = render(<ImageStreamHero images={images.slice(0, 3)} cards={2} onImageSelect={() => {}} />);
    const card3 = cardsOf(few.container)[3];
    lap(card3);
    expect(card3.querySelector('img')!.getAttribute('src')).toBe(images[0].src);
  });

  it('a hover picks the largest card under the pointer once per frame, freezes all and shows the pointer', () => {
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => { frames.push(cb); return frames.length; });
    vi.stubGlobal('cancelAnimationFrame', () => {});
    const onImageSelect = vi.fn();
    const { container } = render(<ImageStreamHero images={images} cards={2} onImageSelect={onImageSelect} />);
    const cards = cardsOf(container);
    cards[0].dataset.rect = '0,0,100,100';
    cards[2].dataset.rect = '20,20,300,300';
    fireEvent.pointerMove(layerOf(container), { clientX: 50, clientY: 50, pointerType: 'mouse' });
    fireEvent.pointerMove(layerOf(container), { clientX: 60, clientY: 60, pointerType: 'mouse' });
    expect(frames).toHaveLength(1);
    flushFrames();
    expect(layerOf(container).style.cursor).toBe('pointer');
    expect(cardsOf(container).map((c) => c.style.animationPlayState)).toEqual(['paused', 'paused', 'paused', 'paused']);
    expect(cardsOf(container)[2].style.zIndex).toBe('20');
    expect(cardsOf(container)[2].querySelector('button')!.getAttribute('data-active')).toBe('true');
    fireEvent.click(layerOf(container));
    expect(onImageSelect).toHaveBeenCalledWith(2);
    fireEvent.pointerLeave(layerOf(container), { pointerType: 'mouse' });
    expect(layerOf(container).style.cursor).toBe('');
    expect(cardsOf(container)[0].style.animationPlayState).toBe('');
  });

  it('a touch takes the nearest card within the slop and keeps it while the finger rolls', () => {
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => { frames.push(cb); return frames.length; });
    vi.stubGlobal('cancelAnimationFrame', () => {});
    const onImageSelect = vi.fn();
    const { container } = render(<ImageStreamHero images={images} cards={2} onImageSelect={onImageSelect} />);
    const cards = cardsOf(container);
    cards[1].dataset.rect = '100,100,200,200';
    cards[3].dataset.rect = '300,300,400,400';
    // 15px left of card 1: inside the 22px slop.
    fireEvent.pointerDown(layerOf(container), { clientX: 85, clientY: 150, pointerType: 'touch' });
    expect(cardsOf(container)[1].style.zIndex).toBe('20');
    // Rolls 10px onto nothing: below the 16px sticky distance, no new pick.
    fireEvent.pointerMove(layerOf(container), { clientX: 75, clientY: 150, pointerType: 'touch' });
    expect(frames).toHaveLength(0);
    // A real drag to card 3 picks again.
    fireEvent.pointerMove(layerOf(container), { clientX: 350, clientY: 350, pointerType: 'touch' });
    flushFrames();
    expect(cardsOf(container)[3].style.zIndex).toBe('20');
    fireEvent.click(layerOf(container));
    expect(onImageSelect).toHaveBeenCalledWith(3);
    // A mouse gets no slop.
    fireEvent.pointerDown(layerOf(container), { clientX: 85, clientY: 150, pointerType: 'mouse' });
    expect(cardsOf(container).some((c) => c.style.zIndex === '20')).toBe(false);
  });

  it('a focused card is lifted toward the viewer in proportion to its depth', () => {
    const real = window.getComputedStyle;
    vi.spyOn(window, 'getComputedStyle').mockImplementation((el: Element) => {
      const style = el.getAttribute('style') ?? '';
      if (style.includes('perspective')) return { perspective: '600px' } as CSSStyleDeclaration;
      if (style.includes('margin-left')) return { transform: 'matrix3d(stub)' } as CSSStyleDeclaration;
      return real(el);
    });
    vi.stubGlobal('DOMMatrixReadOnly', class { m41 = 120; m42 = -30; m43 = 200; });
    const { container } = render(<ImageStreamHero images={images} cards={3} onImageSelect={() => {}} />);
    fireEvent.focus(cardsOf(container)[4].querySelector('button')!);
    const card = cardsOf(container)[4];
    expect(card.style.zIndex).toBe('20');
    expect(card.getAttribute('style')).toMatchSnapshot();
    fireEvent.blur(card.querySelector('button')!);
    expect(cardsOf(container)[4].getAttribute('style')).not.toContain('translate');
  });

  it('gives no lift when the card sits behind the eye', () => {
    vi.spyOn(window, 'getComputedStyle').mockImplementation((el: Element) =>
      ((el.getAttribute('style') ?? '').includes('perspective') ? { perspective: '100px' } : { transform: 'x' }) as CSSStyleDeclaration);
    vi.stubGlobal('DOMMatrixReadOnly', class { m41 = 0; m42 = 0; m43 = 150; });
    const { container } = render(<ImageStreamHero images={images} cards={3} onImageSelect={() => {}} />);
    fireEvent.focus(cardsOf(container)[0].querySelector('button')!);
    expect(cardsOf(container)[0].getAttribute('style')).not.toContain('translate');
    expect(cardsOf(container)[0].style.zIndex).toBe('20');
  });
});
