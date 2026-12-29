import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { findCardPhoto, forgetTappedPhoto, noteTappedPhoto, photoIdentity, tappedCopyOf, watchTaps } from './tappedPhoto';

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

afterEach(forgetTappedPhoto);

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

describe('tappedCopyOf', () => {
  it('gives the listing the copy its card was showing, and only that one', () => {
    watchTaps();
    const photo = document.getElementById('photo') as HTMLImageElement;
    photo.src = 'https://media.example.com/photos/abc/w640.webp';
    el('address').click();
    noteTappedPhoto();
    expect(tappedCopyOf('https://media.example.com/photos/abc/w1280.webp')).toBe(photo.src);
    expect(tappedCopyOf('https://media.example.com/photos/xyz/w1280.webp')).toBeNull();
    forgetTappedPhoto();
    expect(tappedCopyOf('https://media.example.com/photos/abc/w1280.webp')).toBeNull();
  });

  it('knows one external photo by its original address, whatever the size', () => {
    const proxied = (w: number) => `https://api.example.com/api/image-proxy?url=${encodeURIComponent('https://feed.example.com/1.jpg')}&w=${w}`;
    expect(photoIdentity(proxied(480))).toBe(photoIdentity(proxied(1280)));
  });
});
