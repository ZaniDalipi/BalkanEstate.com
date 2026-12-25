/**
 * Characterization of the shared animation pieces still in use, before
 * the file's split: Animated (hidden until seen, then shown; once or
 * every time; the element, delay and classes), FadeIn and SlideIn,
 * PageTransition (shown on the next frame), AnimatedNumber (counts up
 * with an ease-out once half seen) and the Skeleton placeholders.
 * IntersectionObserver and animation frames are replaced by fakes.
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from 'vitest';
import { act, render } from '@testing-library/react';
import { Animated, AnimatedNumber, FadeIn, PageTransition, Skeleton, SkeletonCard, SlideIn } from '@/src/shared/components/ui/Animations';

type Entry = { isIntersecting: boolean };
const observers: { cb: (e: Entry[]) => void; options: unknown; observed: Element[]; unobserve: Mock<(el: Element) => void>; disconnect: Mock<() => void> }[] = [];
class FakeIO {
  rec: (typeof observers)[number];
  constructor(cb: (e: Entry[]) => void, options: unknown) {
    this.rec = { cb, options, observed: [], unobserve: vi.fn<(el: Element) => void>(), disconnect: vi.fn<() => void>() };
    observers.push(this.rec);
  }
  observe(el: Element) { this.rec.observed.push(el); }
  unobserve(el: Element) { this.rec.unobserve(el); }
  disconnect() { this.rec.disconnect(); }
}
let frames: Map<number, FrameRequestCallback>;
let nextFrame = 0;
const runFrame = (time: number) => act(() => { const due = [...frames]; frames.clear(); due.forEach(([, cb]) => cb(time)); });
const see = (i: number, isIntersecting = true) => act(() => observers[i].cb([{ isIntersecting }]));

beforeEach(() => {
  observers.length = 0;
  frames = new Map();
  vi.stubGlobal('IntersectionObserver', FakeIO);
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => { frames.set(++nextFrame, cb); return nextFrame; });
  vi.stubGlobal('cancelAnimationFrame', (id: number) => { frames.delete(id); });
});
afterEach(() => vi.unstubAllGlobals());

describe('shared animations (characterization)', () => {
  it('Animated: hidden until seen, then shown once', () => {
    const { container, unmount } = render(<Animated as="section" variant="scaleIn" duration="slow" delay={120} className="extra">hi</Animated>);
    expect(container.innerHTML).toMatchSnapshot();
    expect(observers[0].options).toEqual({ threshold: 0.1, rootMargin: '0px' });
    expect(observers[0].observed).toEqual([container.firstChild]);
    see(0);
    expect(container.innerHTML).toMatchSnapshot();
    expect(observers[0].unobserve).toHaveBeenCalledWith(container.firstChild);
    see(0, false);
    expect((container.firstChild as HTMLElement).className).toContain('opacity-100 scale-100');
    unmount();
    expect(observers[0].disconnect).toHaveBeenCalled();
  });

  it('Animated: every time when not once, with the defaults', () => {
    const { container } = render(<Animated once={false} threshold={0.4}>x</Animated>);
    const el = container.firstChild as HTMLElement;
    expect([el.tagName, el.className, el.getAttribute('style')]).toEqual(['DIV', 'transition-all ease-out transform duration-300 opacity-0 translate-y-6 ', null]);
    expect(observers[0].options).toEqual({ threshold: 0.4, rootMargin: '0px' });
    see(0);
    expect(el.className).toBe('transition-all ease-out transform duration-300 opacity-100 translate-y-0 ');
    expect(observers[0].unobserve).not.toHaveBeenCalled();
    see(0, false);
    expect(el.className).toBe('transition-all ease-out transform duration-300 opacity-0 translate-y-6 ');
  });

  it('FadeIn and SlideIn in each direction', () => {
    const { container } = render(
      <div>
        <FadeIn duration="fast" delay={50} className="f">a</FadeIn>
        <SlideIn>b</SlideIn>
        <SlideIn direction="down" duration="slower">c</SlideIn>
        <SlideIn direction="left">d</SlideIn>
        <SlideIn direction="right" className="r">e</SlideIn>
      </div>,
    );
    expect(container.innerHTML).toMatchSnapshot();
  });

  it('PageTransition shows its content on the next frame, and cancels it when gone first', () => {
    const { container, unmount } = render(<PageTransition className="page">p</PageTransition>);
    expect(container.innerHTML).toMatchSnapshot();
    runFrame(16);
    expect((container.firstChild as HTMLElement).className).toBe('transition-all duration-300 ease-out opacity-100 translate-y-0 page');
    unmount();
    render(<PageTransition>q</PageTransition>).unmount();
    expect(frames.size).toBe(0);
  });

  it('AnimatedNumber counts up with an ease-out once half seen', () => {
    const { container } = render(<AnimatedNumber value={200} decimals={1} prefix="€" suffix="k" className="num" />);
    expect(container.innerHTML).toBe('<span class="num">€0.0k</span>');
    expect(observers[0].options).toEqual({ threshold: 0.5, rootMargin: '0px' });
    expect(frames.size).toBe(0);
    see(0);
    runFrame(1000);
    expect(container.textContent).toBe('€0.0k');
    runFrame(1500);
    expect(container.textContent).toBe('€175.0k');
    runFrame(2000);
    expect(container.textContent).toBe('€200.0k');
    expect(frames.size).toBe(0);
  });

  it('Skeleton variants and the card placeholder', () => {
    const { container } = render(
      <div>
        <Skeleton />
        <Skeleton variant="circular" width={40} animation="wave" className="c" />
        <Skeleton variant="rectangular" height={10} animation="none" />
        <Skeleton variant="rounded" width="50%" height="2rem" />
        <SkeletonCard className="card" />
      </div>,
    );
    expect(container.innerHTML).toMatchSnapshot();
  });
});
