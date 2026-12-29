import { afterEach, describe, expect, it, vi } from 'vitest';
import { coverDone, type CoverState } from './pageCover';
import { pageInViewReady, pageLayout } from './pageInView';

const state = (over: Partial<CoverState>): CoverState => ({
  now: 1500, since: 1000, arrivedAt: 1100, movedAt: 1200, fetching: false, inViewReady: true, ...over,
});

describe('coverDone', () => {
  it('shows the page once its data and photos are there', () => {
    expect(coverDone(state({}))).toBe(true);
    expect(coverDone(state({ fetching: true }))).toBe(false);
    expect(coverDone(state({ inViewReady: false }))).toBe(false);
  });

  it('is never a mere flash', () => {
    expect(coverDone(state({ now: 1400 }))).toBe(false);
  });

  it('waits until nothing moves any more', () => {
    expect(coverDone(state({ now: 1600, movedAt: 1550 }))).toBe(false);
    expect(coverDone(state({ now: 1700, movedAt: 1550 }))).toBe(true);
  });

  it('does not hold a finished page for requests that change nothing in view', () => {
    expect(coverDone(state({ now: 1700, fetching: true }))).toBe(true);
    expect(coverDone(state({ now: 1700, inViewReady: false }))).toBe(false);
  });

  it('stops waiting for a page that keeps loading', () => {
    expect(coverDone(state({ now: 4100, fetching: true, inViewReady: false }))).toBe(true);
  });

  it('waits for a page that is still coming, and gives up in the end', () => {
    expect(coverDone(state({ now: 9000, arrivedAt: null }))).toBe(false);
    expect(coverDone(state({ now: 11_000, arrivedAt: null }))).toBe(true);
  });
});

describe('pageInViewReady', () => {
  afterEach(() => { document.body.innerHTML = ''; });

  function photo(top: number, complete: boolean) {
    const img = document.createElement('img');
    Object.defineProperty(img, 'complete', { value: complete });
    img.getBoundingClientRect = vi.fn(() => new DOMRect(0, top, 300, 200));
    return document.body.appendChild(img);
  }

  it('waits for photos in view only', () => {
    photo(0, true);
    photo(5000, false);
    expect(pageInViewReady(document)).toBe(true);
    const loading = photo(100, false);
    expect(pageInViewReady(document)).toBe(false);
    loading.setAttribute('data-has-preview', '');
    expect(pageInViewReady(document)).toBe(true);
  });

  it('waits for placeholders, but not for decoration', () => {
    const pulse = document.body.appendChild(document.createElement('div'));
    pulse.className = 'animate-pulse';
    pulse.getBoundingClientRect = () => new DOMRect(0, 0, 8, 8);
    expect(pageInViewReady(document)).toBe(true);
    pulse.getBoundingClientRect = () => new DOMRect(0, 0, 300, 20);
    expect(pageInViewReady(document)).toBe(false);
  });
});

describe('pageLayout', () => {
  it('changes when parts are added or the page scrolls, and not otherwise', () => {
    const page = document.createElement('main');
    const before = pageLayout(page);
    expect(pageLayout(page)).toBe(before);
    page.appendChild(document.createElement('p'));
    const added = pageLayout(page);
    expect(added).not.toBe(before);
    page.scrollTop = 300;
    expect(pageLayout(page)).not.toBe(added);
  });
});
