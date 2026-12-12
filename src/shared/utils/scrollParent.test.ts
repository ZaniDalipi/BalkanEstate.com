import { describe, expect, it } from 'vitest';
import { findScrollParent, scrollTimelineReachesScroller } from './scrollParent';

describe('findScrollParent', () => {
  it('finds the scrolling ancestor, and null when only the window scrolls', () => {
    const main = document.createElement('main');
    main.style.overflowY = 'auto';
    Object.defineProperty(main, 'scrollHeight', { value: 2000 });
    Object.defineProperty(main, 'clientHeight', { value: 800 });
    const inner = document.createElement('div');
    const card = document.createElement('div');
    inner.appendChild(card);
    main.appendChild(inner);
    document.body.appendChild(main);
    expect(findScrollParent(card)).toBe(main);
    const loose = document.createElement('div');
    document.body.appendChild(loose);
    expect(findScrollParent(loose)).toBeNull();
  });
});

describe('scrollTimelineReachesScroller', () => {
  const build = (wrapperOverflow: string) => {
    const main = document.createElement('main');
    main.style.overflowY = 'auto';
    Object.defineProperty(main, 'scrollHeight', { value: 2000 });
    Object.defineProperty(main, 'clientHeight', { value: 800 });
    const section = document.createElement('section');
    section.style.overflowX = wrapperOverflow;
    section.style.overflowY = wrapperOverflow;
    const stage = document.createElement('div');
    section.appendChild(stage);
    main.appendChild(section);
    document.body.appendChild(main);
    return { main, stage };
  };

  it('reaches the scroller through plain and clipped wrappers', () => {
    const { main, stage } = build('clip');
    expect(scrollTimelineReachesScroller(stage)).toBe(true);
    main.remove();
  });

  it('is stopped by an overflow-hidden wrapper, which is a scroll box that never scrolls', () => {
    const { main, stage } = build('hidden');
    expect(scrollTimelineReachesScroller(stage)).toBe(false);
    main.remove();
  });
});
