import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { findCardPhoto, noteTappedPhoto, takeTappedPhoto, watchTaps } from './tappedPhoto';

/** jsdom neither loads nor lays out images: say what a loaded one looks like. */
function loaded(id: string, { width = 180, height = 135, natural = 640 } = {}) {
  const img = document.getElementById(id) as HTMLImageElement;
  Object.defineProperty(img, 'complete', { value: true });
  Object.defineProperty(img, 'naturalWidth', { value: natural });
  img.getBoundingClientRect = () => new DOMRect(10, 200, width, height);
  return img;
}

const el = (id: string) => document.getElementById(id) as HTMLElement;

beforeEach(() => {
  document.body.innerHTML = `
    <main>
      <div role="article">
        <div><img id="blur" aria-hidden="true" src="/lqip.webp"><div class="opacity-0"><img id="slide" src="/2.webp"></div><img id="photo" src="/1.webp"></div>
        <p id="address">Tirana</p>
      </div>
      <article><img id="other" src="/other.webp"></article>
      <button id="plain">Open</button>
    </main>`;
  ['blur', 'slide', 'photo', 'other'].forEach((id) => loaded(id));
});

afterEach(() => {
  vi.unstubAllGlobals();
  takeTappedPhoto();
});

describe('findCardPhoto', () => {
  it('finds the showing photo of the card, wherever on the card the tap lands', () => {
    expect(findCardPhoto(el('address'))?.id).toBe('photo');
    expect(findCardPhoto(el('photo'))?.id).toBe('photo');
  });

  it("never takes another listing's photo for a control outside the cards", () => {
    expect(findCardPhoto(el('plain'))).toBeNull();
  });

  it('ignores an avatar', () => {
    document.body.innerHTML = '<main><button><img id="avatar" src="/a.webp"><span id="name">Ana</span></button></main>';
    loaded('avatar', { width: 40, height: 40 });
    expect(findCardPhoto(el('name'))).toBeNull();
  });
});

describe('noteTappedPhoto', () => {
  const onPhone = (phone: boolean) =>
    vi.spyOn(window, 'matchMedia').mockImplementation((query) => ({ matches: phone && query.includes('max-width') }) as MediaQueryList);

  beforeEach(() => {
    watchTaps();
    Element.prototype.animate = vi.fn();
  });

  it('notes the tapped photo once', () => {
    onPhone(true);
    el('address').click();
    noteTappedPhoto();
    expect(takeTappedPhoto()).toMatchObject({ src: expect.stringContaining('/1.webp'), box: { left: 10, top: 200, width: 180, height: 135 } });
    expect(takeTappedPhoto()).toBeNull();
  });

  it('notes nothing on a desktop', () => {
    onPhone(false);
    el('address').click();
    noteTappedPhoto();
    expect(takeTappedPhoto()).toBeNull();
  });
});
